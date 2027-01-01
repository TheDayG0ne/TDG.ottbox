/*
 * tdg-ottboxd - TDG.ottbox daemon for jailbroken Apple TV 3 (and host testing).
 *
 * Provides:
 * - Static web UI serving
 * - Real JSON API for status/mode/settings/player/kiosk/tv/log
 * - Persistent state (JSON file)
 * - Reboot action via configurable command
 */
#define _GNU_SOURCE
#include <arpa/inet.h>
#include <ctype.h>
#include <errno.h>
#include <fcntl.h>
#include <limits.h>
#include <netinet/in.h>
#include <signal.h>
#include <stdarg.h>
#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include <sys/socket.h>
#include <sys/stat.h>
#include <sys/types.h>
#include <sys/wait.h>
#include <time.h>
#include <unistd.h>

#define TDG_NAME "TDG.ottbox"
#define TDG_DEFAULT_PORT 8080

static volatile sig_atomic_t g_running = 1;
static char g_webroot[PATH_MAX] = "../../webui";
static char g_state_path[PATH_MAX] = "/tmp/tdg-ottbox-state.json";
static char g_log_path[PATH_MAX] = "/tmp/tdg-ottbox.log";
static char g_player_cmd[1024] = "";
static char g_stop_cmd[256] = "";

static char g_mode[16] = "tv";
static char g_status[32] = "idle";
static char g_player_url[1024] = "";
static char g_kiosk_url[1024] = "";
static char g_kiosk_type[16] = "stream";
static char g_m3u_url[1024] = "";
static int g_brightness = 100;
static int g_animations = 1;
static int g_dhcp = 1;
static char g_ip[128] = "";

static void on_signal(int sig) { (void)sig; g_running = 0; }
static void on_sigchld(int sig) { (void)sig; while (waitpid(-1, NULL, WNOHANG) > 0) {} }

static void run_cmd_bg(const char *cmd) {
    if (!cmd || !*cmd) return;
    pid_t pid = fork();
    if (pid == 0) {
        execl("/bin/sh", "sh", "-c", cmd, (char *)NULL);
        _exit(127);
    }
}

static void run_url_cmd(const char *tmpl, const char *url) {
    char cmd[1400];
    const char *p;
    char *o = cmd;
    size_t left = sizeof(cmd) - 1;
    if (!tmpl || !*tmpl) return;
    for (p = tmpl; *p && left > 0; ) {
        if (p[0] == '%' && p[1] == 'U' && p[2] == 'R' && p[3] == 'L' && p[4] == '%') {
            size_t n = strlen(url ? url : "");
            if (n > left) n = left;
            memcpy(o, url ? url : "", n); o += n; left -= n;
            p += 5;
        } else {
            *o++ = *p++; left--;
        }
    }
    *o = '\0';
    run_cmd_bg(cmd);
}

static void set_str(char *dst, size_t dstsz, const char *src) {
    if (!src) src = "";
    snprintf(dst, dstsz, "%s", src);
}

static const char *env_or(const char *name, const char *def) {
    const char *v = getenv(name);
    return (v && *v) ? v : def;
}

static int path_is_dir(const char *p) { struct stat st; return stat(p,&st)==0 && S_ISDIR(st.st_mode); }

static void init_paths(void) {
    const char *wr = getenv("TDG_WEBROOT");
    if (wr && *wr) set_str(g_webroot, sizeof(g_webroot), wr);
    else if (path_is_dir("/usr/local/share/tdg-ottbox/webui")) set_str(g_webroot, sizeof(g_webroot), "/usr/local/share/tdg-ottbox/webui");
    else if (path_is_dir("/var/mobile/TDG.ottbox/webui")) set_str(g_webroot, sizeof(g_webroot), "/var/mobile/TDG.ottbox/webui");
    else if (path_is_dir("./webui")) set_str(g_webroot, sizeof(g_webroot), "./webui");
    set_str(g_state_path, sizeof(g_state_path), env_or("TDG_STATE_PATH", "/var/mobile/Library/TDG.ottbox/state.json"));
    if (!path_is_dir("/var/mobile/Library")) set_str(g_state_path, sizeof(g_state_path), env_or("TDG_STATE_PATH", "/tmp/tdg-ottbox-state.json"));
    set_str(g_log_path, sizeof(g_log_path), env_or("TDG_LOG_PATH", "/tmp/tdg-ottbox.log"));
    set_str(g_player_cmd, sizeof(g_player_cmd), env_or("TDG_PLAYER_CMD", ""));
    set_str(g_stop_cmd, sizeof(g_stop_cmd), env_or("TDG_STOP_CMD", ""));
}

static const char *guess_type(const char *path) {
    const char *ext = strrchr(path, '.');
    if (!ext) return "application/octet-stream";
    if (!strcmp(ext, ".html")) return "text/html; charset=utf-8";
    if (!strcmp(ext, ".css")) return "text/css; charset=utf-8";
    if (!strcmp(ext, ".js")) return "application/javascript; charset=utf-8";
    if (!strcmp(ext, ".json")) return "application/json; charset=utf-8";
    if (!strcmp(ext, ".svg")) return "image/svg+xml";
    if (!strcmp(ext, ".png")) return "image/png";
    if (!strcmp(ext, ".jpg") || !strcmp(ext, ".jpeg")) return "image/jpeg";
    if (!strcmp(ext, ".ico")) return "image/x-icon";
    if (!strcmp(ext, ".txt")) return "text/plain; charset=utf-8";
    return "application/octet-stream";
}

static void send_headers(int fd, const char *status, const char *ctype, size_t len) {
    char hdr[640];
    int n = snprintf(hdr, sizeof(hdr),
                     "HTTP/1.1 %s\r\n"
                     "Content-Type: %s\r\n"
                     "Content-Length: %zu\r\n"
                     "Access-Control-Allow-Origin: *\r\n"
                     "Access-Control-Allow-Methods: GET, POST, OPTIONS\r\n"
                     "Access-Control-Allow-Headers: Content-Type\r\n"
                     "Cache-Control: no-store\r\n"
                     "Connection: close\r\n\r\n",
                     status, ctype, len);
    if (n > 0) (void)write(fd, hdr, (size_t)n);
}
static void send_text(int fd, const char *status, const char *ctype, const char *body) {
    size_t len = strlen(body);
    send_headers(fd, status, ctype, len);
    (void)write(fd, body, len);
}
static void send_json(int fd, const char *status, const char *body) {
    send_text(fd, status, "application/json; charset=utf-8", body);
}

static void json_escape(const char *in, char *out, size_t outsz) {
    size_t j = 0;
    if (!in) in = "";
    for (size_t i = 0; in[i] && j + 6 < outsz; i++) {
        unsigned char c = (unsigned char)in[i];
        if (c == '"' || c == '\\') { out[j++]='\\'; out[j++]=(char)c; }
        else if (c == '\n') { out[j++]='\\'; out[j++]='n'; }
        else if (c == '\r') { out[j++]='\\'; out[j++]='r'; }
        else if (c == '\t') { out[j++]='\\'; out[j++]='t'; }
        else if (c >= 32) out[j++] = (char)c;
    }
    out[j] = '\0';
}

static void log_line(const char *fmt, ...) {
    FILE *f = fopen(g_log_path, "a");
    if (!f) return;
    time_t t = time(NULL);
    struct tm tm; localtime_r(&t, &tm);
    char ts[64]; strftime(ts, sizeof(ts), "%Y-%m-%d %H:%M:%S", &tm);
    fprintf(f, "[%s] ", ts);
    va_list ap; va_start(ap, fmt); vfprintf(f, fmt, ap); va_end(ap);
    fprintf(f, "\n");
    fclose(f);
}

static void save_state(void) {
    char p[1200], k[1200], m[1200], ip[128];
    json_escape(g_player_url, p, sizeof(p));
    json_escape(g_kiosk_url, k, sizeof(k));
    json_escape(g_m3u_url, m, sizeof(m));
    json_escape(g_ip, ip, sizeof(ip));
    char buf[4096];
    snprintf(buf, sizeof(buf),
        "{\n  \"project\":\"TDG.ottbox\",\n  \"author\":\"TheDayG0ne\",\n  \"platform\":\"appletv3\",\n"
        "  \"version\":\"0.1.0\",\n  \"mode\":\"%s\",\n  \"status\":\"%s\",\n"
        "  \"player_url\":\"%s\",\n  \"kiosk_url\":\"%s\",\n  \"kiosk_type\":\"%s\",\n  \"m3u_url\":\"%s\",\n"
        "  \"network\":{\"dhcp\":%s,\"ip\":\"%s\"},\n"
        "  \"screen\":{\"brightness\":%d,\"animations\":%s}\n}\n",
        g_mode, g_status, p, k, g_kiosk_type, m, g_dhcp?"true":"false", ip, g_brightness, g_animations?"true":"false");
    FILE *f = fopen(g_state_path, "w");
    if (!f) return;
    fputs(buf, f);
    fclose(f);
}

static int json_get_string(const char *json, const char *key, char *out, size_t outsz) {
    char pat[128];
    snprintf(pat, sizeof(pat), "\"%s\"", key);
    const char *p = strstr(json, pat);
    if (!p) return 0;
    p = strchr(p + strlen(pat), ':');
    if (!p) return 0;
    p++;
    while (*p == ' ' || *p == '\t' || *p == '\r' || *p == '\n') p++;
    if (*p != '"') return 0;
    p++;
    size_t j = 0;
    while (*p && *p != '"' && j + 1 < outsz) {
        if (*p == '\\' && p[1]) {
            p++;
            if (*p == 'n') out[j++] = '\n';
            else if (*p == 't') out[j++] = '\t';
            else if (*p == 'r') out[j++] = '\r';
            else out[j++] = *p;
            p++;
        } else {
            out[j++] = *p++;
        }
    }
    out[j] = '\0';
    return 1;
}
static int json_get_bool(const char *json, const char *key, int *out) {
    char pat[128];
    snprintf(pat, sizeof(pat), "\"%s\"", key);
    const char *p = strstr(json, pat);
    if (!p) return 0;
    p = strchr(p + strlen(pat), ':');
    if (!p) return 0;
    p++; while (*p == ' ' || *p == '\t' || *p == '\r' || *p == '\n') p++;
    if (!strncmp(p, "true", 4)) { *out = 1; return 1; }
    if (!strncmp(p, "false", 5)) { *out = 0; return 1; }
    return 0;
}
static int json_get_int(const char *json, const char *key, int *out) {
    char pat[128];
    snprintf(pat, sizeof(pat), "\"%s\"", key);
    const char *p = strstr(json, pat);
    if (!p) return 0;
    p = strchr(p + strlen(pat), ':');
    if (!p) return 0;
    p++; while (*p == ' ' || *p == '\t' || *p == '\r' || *p == '\n') p++;
    if (*p == '-' || isdigit((unsigned char)*p)) { *out = atoi(p); return 1; }
    return 0;
}

static void load_state(void) {
    FILE *f = fopen(g_state_path, "rb");
    if (!f) return;
    fseek(f, 0, SEEK_END);
    long sz = ftell(f);
    if (sz < 0 || sz > 65536) { fclose(f); return; }
    fseek(f, 0, SEEK_SET);
    char *buf = (char *)malloc((size_t)sz + 1);
    if (!buf) { fclose(f); return; }
    size_t n = fread(buf, 1, (size_t)sz, f);
    fclose(f);
    buf[n] = '\0';
    char tmp[1200];
    if (json_get_string(buf, "mode", tmp, sizeof(tmp))) {
        if (!strcmp(tmp,"tv")||!strcmp(tmp,"player")||!strcmp(tmp,"kiosk")) set_str(g_mode,sizeof(g_mode),tmp);
    }
    if (json_get_string(buf, "status", tmp, sizeof(tmp))) set_str(g_status,sizeof(g_status),tmp);
    if (json_get_string(buf, "player_url", tmp, sizeof(tmp))) set_str(g_player_url,sizeof(g_player_url),tmp);
    if (json_get_string(buf, "kiosk_url", tmp, sizeof(tmp))) set_str(g_kiosk_url,sizeof(g_kiosk_url),tmp);
    if (json_get_string(buf, "kiosk_type", tmp, sizeof(tmp))) set_str(g_kiosk_type,sizeof(g_kiosk_type),tmp);
    if (json_get_string(buf, "m3u_url", tmp, sizeof(tmp))) set_str(g_m3u_url,sizeof(g_m3u_url),tmp);
    if (json_get_string(buf, "ip", tmp, sizeof(tmp))) set_str(g_ip,sizeof(g_ip),tmp);
    json_get_bool(buf, "dhcp", &g_dhcp);
    json_get_bool(buf, "animations", &g_animations);
    json_get_int(buf, "brightness", &g_brightness);
    free(buf);
}

static void status_json(char *out, size_t outsz) {
    char p[1200], k[1200], m[1200], ip[128];
    json_escape(g_player_url, p, sizeof(p));
    json_escape(g_kiosk_url, k, sizeof(k));
    json_escape(g_m3u_url, m, sizeof(m));
    json_escape(g_ip, ip, sizeof(ip));
    snprintf(out, outsz,
        "{\"project\":\"TDG.ottbox\",\"author\":\"TheDayG0ne\",\"platform\":\"appletv3\","
        "\"version\":\"0.1.0\",\"mode\":\"%s\",\"status\":\"%s\","
        "\"player_url\":\"%s\",\"kiosk_url\":\"%s\",\"kiosk_type\":\"%s\",\"m3u_url\":\"%s\","
        "\"network\":{\"dhcp\":%s,\"ip\":\"%s\"},"
        "\"screen\":{\"brightness\":%d,\"animations\":%s}}",
        g_mode, g_status, p, k, g_kiosk_type, m, g_dhcp?"true":"false", ip, g_brightness, g_animations?"true":"false");
}

static int read_file(const char *path, unsigned char **out, size_t *out_len) {
    struct stat st;
    if (stat(path, &st) != 0 || !S_ISREG(st.st_mode)) return -1;
    if (st.st_size > 10 * 1024 * 1024) return -1;
    FILE *f = fopen(path, "rb");
    if (!f) return -1;
    unsigned char *buf = (unsigned char *)malloc((size_t)st.st_size + 1);
    if (!buf) { fclose(f); return -1; }
    size_t n = fread(buf, 1, (size_t)st.st_size, f);
    fclose(f);
    buf[n] = '\0';
    *out = buf;
    *out_len = n;
    return 0;
}

static void serve_file(int fd, const char *url_path) {
    char rel[1024];
    const char *p = url_path ? url_path : "/";
    if (strchr(p, '?')) {
        size_t q = (size_t)(strchr(p, '?') - p);
        if (q >= sizeof(rel)) q = sizeof(rel) - 1;
        memcpy(rel, p, q); rel[q] = '\0'; p = rel;
    }
    if (strstr(p, "..")) { send_json(fd, "400 Bad Request", "{\"error\":\"bad path\"}"); return; }
    char path[PATH_MAX];
    int wn = (!strcmp(p, "/")) ? snprintf(path, sizeof(path), "%s/index.html", g_webroot)
                               : snprintf(path, sizeof(path), "%s%s", g_webroot, p);
    if (wn < 0 || (size_t)wn >= sizeof(path)) { send_json(fd, "414 URI Too Long", "{\"error\":\"path too long\"}"); return; }
    struct stat st;
    if (stat(path, &st) == 0 && S_ISDIR(st.st_mode)) {
        size_t n = strlen(path);
        if (n + 12 >= sizeof(path)) { send_json(fd, "414 URI Too Long", "{\"error\":\"path too long\"}"); return; }
        strcat(path, "/index.html");
    }
    unsigned char *buf = NULL; size_t len = 0;
    if (read_file(path, &buf, &len) != 0) { send_json(fd, "404 Not Found", "{\"error\":\"not found\"}"); return; }
    send_headers(fd, "200 OK", guess_type(path), len);
    (void)write(fd, buf, len);
    free(buf);
}

static int run_command(const char *cmd) {
    pid_t pid = fork();
    if (pid < 0) return -1;
    if (pid == 0) {
        execl("/bin/sh", "sh", "-c", cmd, (char *)NULL);
        _exit(127);
    }
    return 0; /* async */
}

static void handle_api(int fd, const char *method, const char *path, const char *body) {
    char json[8192];
    if (!strcmp(method, "GET") && (!strcmp(path, "/api/status") || !strcmp(path, "/cgi-bin/status"))) {
        status_json(json, sizeof(json)); send_json(fd, "200 OK", json); return;
    }
    if (!strcmp(method, "GET") && !strcmp(path, "/api/mode")) {
        snprintf(json, sizeof(json), "{\"mode\":\"%s\"}", g_mode); send_json(fd, "200 OK", json); return;
    }
    if (!strcmp(method, "POST") && !strcmp(path, "/api/mode")) {
        char v[32] = {0};
        if (json_get_string(body, "mode", v, sizeof(v)) && (!strcmp(v,"tv")||!strcmp(v,"player")||!strcmp(v,"kiosk"))) {
            set_str(g_mode, sizeof(g_mode), v); set_str(g_status, sizeof(g_status), "mode_changed"); save_state();
            log_line("mode -> %s", g_mode);
            snprintf(json, sizeof(json), "{\"ok\":true,\"mode\":\"%s\"}", g_mode); send_json(fd, "200 OK", json); return;
        }
        send_json(fd, "400 Bad Request", "{\"ok\":false,\"error\":\"invalid mode\"}"); return;
    }
    if (!strcmp(method, "GET") && !strcmp(path, "/api/settings")) {
        status_json(json, sizeof(json)); send_json(fd, "200 OK", json); return;
    }
    if (!strcmp(method, "POST") && !strcmp(path, "/api/settings")) {
        json_get_bool(body, "dhcp", &g_dhcp);
        json_get_bool(body, "animations", &g_animations);
        json_get_int(body, "brightness", &g_brightness);
        if (g_brightness < 0) g_brightness = 0;
        if (g_brightness > 100) g_brightness = 100;
        char tmp[128];
        if (json_get_string(body, "ip", tmp, sizeof(tmp))) set_str(g_ip, sizeof(g_ip), tmp);
        save_state(); log_line("settings updated");
        status_json(json, sizeof(json)); send_json(fd, "200 OK", json); return;
    }
    if (!strcmp(method, "POST") && !strcmp(path, "/api/player/play")) {
        char url[1024] = {0};
        if (!json_get_string(body, "url", url, sizeof(url)) || !url[0]) { send_json(fd, "400 Bad Request", "{\"ok\":false,\"error\":\"url required\"}"); return; }
        set_str(g_player_url, sizeof(g_player_url), url);
        set_str(g_mode, sizeof(g_mode), "player");
        set_str(g_status, sizeof(g_status), "playing");
        if (*g_player_cmd) run_url_cmd(g_player_cmd, g_player_url);
        save_state(); log_line("player play: %s", g_player_url);
        status_json(json, sizeof(json)); send_json(fd, "200 OK", json); return;
    }
    if (!strcmp(method, "POST") && !strcmp(path, "/api/player/stop")) {
        if (*g_stop_cmd) run_cmd_bg(g_stop_cmd);
        set_str(g_status, sizeof(g_status), "stopped"); save_state(); log_line("player stop");
        status_json(json, sizeof(json)); send_json(fd, "200 OK", json); return;
    }
    if (!strcmp(method, "POST") && !strcmp(path, "/api/kiosk/start")) {
        char url[1024] = {0}, type[32] = {0};
        if (!json_get_string(body, "url", url, sizeof(url)) || !url[0]) { send_json(fd, "400 Bad Request", "{\"ok\":false,\"error\":\"url required\"}"); return; }
        set_str(g_kiosk_url, sizeof(g_kiosk_url), url);
        if (json_get_string(body, "type", type, sizeof(type)) && type[0]) set_str(g_kiosk_type, sizeof(g_kiosk_type), type);
        set_str(g_mode, sizeof(g_mode), "kiosk");
        set_str(g_status, sizeof(g_status), "kiosk_running");
        if (*g_player_cmd) run_url_cmd(g_player_cmd, g_kiosk_url);
        save_state(); log_line("kiosk start: %s (%s)", g_kiosk_url, g_kiosk_type);
        status_json(json, sizeof(json)); send_json(fd, "200 OK", json); return;
    }
    if (!strcmp(method, "POST") && !strcmp(path, "/api/kiosk/stop")) {
        if (*g_stop_cmd) run_cmd_bg(g_stop_cmd);
        set_str(g_status, sizeof(g_status), "stopped"); save_state(); log_line("kiosk stop");
        status_json(json, sizeof(json)); send_json(fd, "200 OK", json); return;
    }
    if (!strcmp(method, "POST") && !strcmp(path, "/api/tv/playlist")) {
        char url[1024] = {0};
        if (!json_get_string(body, "url", url, sizeof(url)) || !url[0]) { send_json(fd, "400 Bad Request", "{\"ok\":false,\"error\":\"url required\"}"); return; }
        set_str(g_m3u_url, sizeof(g_m3u_url), url); set_str(g_mode, sizeof(g_mode), "tv"); set_str(g_status, sizeof(g_status), "playlist_loaded");
        save_state(); log_line("tv playlist: %s", g_m3u_url);
        status_json(json, sizeof(json)); send_json(fd, "200 OK", json); return;
    }
    if (!strcmp(method, "GET") && !strcmp(path, "/api/tv/playlist")) {
        char m[1200]; json_escape(g_m3u_url, m, sizeof(m));
        snprintf(json, sizeof(json), "{\"m3u_url\":\"%s\"}", m); send_json(fd, "200 OK", json); return;
    }
    if (!strcmp(method, "GET") && !strcmp(path, "/api/log")) {
        unsigned char *buf = NULL; size_t len = 0;
        if (read_file(g_log_path, &buf, &len) != 0) { send_json(fd, "200 OK", "{\"log\":\"\"}"); return; }
        /* return as plain text for simplicity */
        send_headers(fd, "200 OK", "text/plain; charset=utf-8", len);
        (void)write(fd, buf, len); free(buf); return;
    }
    if ((!strcmp(method, "POST") || !strcmp(method, "GET")) && (!strcmp(path, "/api/reboot") || !strcmp(path, "/cgi-bin/reboot"))) {
        const char *cmd = env_or("TDG_REBOOT_CMD", "reboot");
        log_line("reboot requested, cmd=%s", cmd);
        save_state();
        if (run_command(cmd) == 0) {
            snprintf(json, sizeof(json), "{\"ok\":true,\"message\":\"reboot command scheduled\",\"cmd\":\"%s\"}", cmd);
            send_json(fd, "200 OK", json);
        } else {
            send_json(fd, "500 Internal Server Error", "{\"ok\":false,\"error\":\"failed to start reboot command\"}");
        }
        return;
    }

    send_json(fd, "404 Not Found", "{\"error\":\"not found\"}");
}

static void handle_client(int fd) {
    char buf[8192];
    ssize_t r = read(fd, buf, sizeof(buf) - 1);
    if (r <= 0) return;
    buf[r] = '\0';

    char method[16] = {0}, path[1024] = {0};
    if (sscanf(buf, "%15s %1023s", method, path) != 2) {
        send_json(fd, "400 Bad Request", "{\"error\":\"bad request\"}");
        return;
    }
    if (!strcmp(method, "OPTIONS")) {
        send_json(fd, "204 No Content", "");
        return;
    }

    const char *body = strstr(buf, "\r\n\r\n");
    body = body ? body + 4 : "";

    if (!strncmp(path, "/api/", 5) || !strncmp(path, "/cgi-bin/", 9)) {
        handle_api(fd, method, path, body);
        return;
    }
    if (!strcmp(method, "GET")) {
        serve_file(fd, path);
        return;
    }
    send_json(fd, "405 Method Not Allowed", "{\"error\":\"method not allowed\"}");
}

int main(int argc, char **argv) {
    int port = TDG_DEFAULT_PORT;
    if (argc > 1 && argv[1] && argv[1][0]) port = atoi(argv[1]);
    if (argc > 2 && argv[2] && argv[2][0]) set_str(g_webroot, sizeof(g_webroot), argv[2]);
    if (port <= 0) port = TDG_DEFAULT_PORT;

    init_paths();
    load_state();

    struct sigaction sa; memset(&sa, 0, sizeof(sa)); sa.sa_handler = on_signal;
    sigaction(SIGINT, &sa, NULL); sigaction(SIGTERM, &sa, NULL);
    struct sigaction sc; memset(&sc, 0, sizeof(sc)); sc.sa_handler = on_sigchld; sc.sa_flags = SA_RESTART | SA_NOCLDSTOP;
    sigaction(SIGCHLD, &sc, NULL);

    int s = socket(AF_INET, SOCK_STREAM, 0);
    if (s < 0) { perror("socket"); return 1; }
    int yes = 1; setsockopt(s, SOL_SOCKET, SO_REUSEADDR, &yes, sizeof(yes));

    struct sockaddr_in addr; memset(&addr, 0, sizeof(addr));
    addr.sin_family = AF_INET;
    addr.sin_addr.s_addr = htonl(INADDR_ANY);
    addr.sin_port = htons((uint16_t)port);
    if (bind(s, (struct sockaddr *)&addr, sizeof(addr)) < 0) { perror("bind"); close(s); return 1; }
    if (listen(s, 16) < 0) { perror("listen"); close(s); return 1; }

    log_line("daemon started on port %d webroot=%s", port, g_webroot);
    fprintf(stderr, "%s daemon listening on 0.0.0.0:%d (webroot=%s, state=%s)\n", TDG_NAME, port, g_webroot, g_state_path);

    while (g_running) {
        struct sockaddr_in caddr; socklen_t clen = sizeof(caddr);
        int c = accept(s, (struct sockaddr *)&caddr, &clen);
        if (c < 0) { if (errno == EINTR) continue; perror("accept"); break; }
        handle_client(c);
        close(c);
    }

    save_state();
    close(s);
    log_line("daemon stopped");
    fprintf(stderr, "%s daemon stopped\n", TDG_NAME);
    return 0;
}
