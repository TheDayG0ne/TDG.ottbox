/*
 * tdg-ottboxd - TDG.ottbox daemon skeleton for jailbroken Apple TV 3.
 *
 * - Serves shared web UI (static files)
 * - Exposes local HTTP API for on-screen app / web UI
 * - Keeps minimal in-memory state (mode/settings) for bring-up
 *
 * Portable host-testable skeleton; ATV3-specific integrations are TODO.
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
#include <unistd.h>

#define TDG_NAME "TDG.ottbox"
#define TDG_DEFAULT_PORT 8080

static volatile sig_atomic_t g_running = 1;
static char g_webroot[PATH_MAX] = "../../webui";

static void on_signal(int sig) { (void)sig; g_running = 0; }

static void set_webroot(const char *v) {
    if (!v || !*v) return;
    snprintf(g_webroot, sizeof(g_webroot), "%s", v);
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
    char hdr[512];
    int n = snprintf(hdr, sizeof(hdr),
                     "HTTP/1.1 %s\r\n"
                     "Content-Type: %s\r\n"
                     "Content-Length: %zu\r\n"
                     "Access-Control-Allow-Origin: *\r\n"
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

static char g_mode[16] = "tv";
static char g_player_url[512] = "";
static char g_kiosk_url[512] = "";

static void json_escape(const char *in, char *out, size_t outsz) {
    size_t j = 0;
    for (size_t i = 0; in[i] && j + 2 < outsz; i++) {
        unsigned char c = (unsigned char)in[i];
        if (c == '"' || c == '\\') { if (j + 2 >= outsz) break; out[j++]='\\'; out[j++]=c; }
        else if (c >= 32 && c < 127) out[j++] = (char)c;
    }
    out[j] = '\0';
}

static void status_json(char *out, size_t outsz) {
    char p[600], k[600];
    json_escape(g_player_url, p, sizeof(p));
    json_escape(g_kiosk_url, k, sizeof(k));
    snprintf(out, outsz,
        "{\"project\":\"TDG.ottbox\",\"author\":\"TheDayG0ne\",\"platform\":\"appletv3\","
        "\"version\":\"0.1.0\",\"mode\":\"%s\",\"status\":\"idle\","
        "\"player_url\":\"%s\",\"kiosk_url\":\"%s\","
        "\"network\":{\"dhcp\":true,\"ip\":\"\"},"
        "\"screen\":{\"brightness\":100,\"animations\":true}}",
        g_mode, p, k);
}

static void set_mode_from_body(const char *body) {
    if (!body) return;
    if (strstr(body, "\"mode\"") && strstr(body, "\"tv\"")) snprintf(g_mode, sizeof(g_mode), "tv");
    if (strstr(body, "\"mode\"") && strstr(body, "\"player\"")) snprintf(g_mode, sizeof(g_mode), "player");
    if (strstr(body, "\"mode\"") && strstr(body, "\"kiosk\"")) snprintf(g_mode, sizeof(g_mode), "kiosk");
    /* very small skeleton parser: extract player_url/kiosk_url if present */
    const char *pu = strstr(body, "\"player_url\"");
    if (pu) {
        const char *q = strchr(pu, ':'); if (q) q = strchr(q, '"');
        if (q) { q++; const char *e = strchr(q, '"'); if (e && (size_t)(e-q) < sizeof(g_player_url)) { memcpy(g_player_url,q,(size_t)(e-q)); g_player_url[e-q]='\0'; } }
    }
    const char *ku = strstr(body, "\"kiosk_url\"");
    if (ku) {
        const char *q = strchr(ku, ':'); if (q) q = strchr(q, '"');
        if (q) { q++; const char *e = strchr(q, '"'); if (e && (size_t)(e-q) < sizeof(g_kiosk_url)) { memcpy(g_kiosk_url,q,(size_t)(e-q)); g_kiosk_url[e-q]='\0'; } }
    }
}

static int read_file(const char *path, unsigned char **out, size_t *out_len) {
    struct stat st;
    if (stat(path, &st) != 0 || !S_ISREG(st.st_mode)) return -1;
    FILE *f = fopen(path, "rb");
    if (!f) return -1;
    unsigned char *buf = (unsigned char *)malloc((size_t)st.st_size);
    if (!buf) { fclose(f); return -1; }
    size_t n = fread(buf, 1, (size_t)st.st_size, f);
    fclose(f);
    *out = buf;
    *out_len = n;
    return 0;
}

static void serve_file(int fd, const char *url_path) {
    char rel[1024];
    const char *p = url_path;
    if (!p || !*p) p = "/";
    if (strchr(p, '?')) {
        size_t q = (size_t)(strchr(p, '?') - p);
        if (q >= sizeof(rel)) q = sizeof(rel) - 1;
        memcpy(rel, p, q);
        rel[q] = '\0';
        p = rel;
    }
    if (strstr(p, "..")) {
        send_json(fd, "400 Bad Request", "{\"error\":\"bad path\"}");
        return;
    }
    char path[PATH_MAX];
    int wn;
    if (!strcmp(p, "/")) {
        wn = snprintf(path, sizeof(path), "%s/index.html", g_webroot);
    } else {
        wn = snprintf(path, sizeof(path), "%s%s", g_webroot, p);
    }
    if (wn < 0 || (size_t)wn >= sizeof(path)) {
        send_json(fd, "414 URI Too Long", "{\"error\":\"path too long\"}");
        return;
    }

    /* If directory, try index.html */
    struct stat st;
    if (stat(path, &st) == 0 && S_ISDIR(st.st_mode)) {
        size_t n = strlen(path);
        if (n + 12 < sizeof(path)) {
            strcat(path, "/index.html");
        } else {
            send_json(fd, "414 URI Too Long", "{\"error\":\"path too long\"}");
            return;
        }
    }

    unsigned char *buf = NULL;
    size_t len = 0;
    if (read_file(path, &buf, &len) != 0) {
        send_json(fd, "404 Not Found", "{\"error\":\"not found\"}");
        return;
    }
    const char *ctype = guess_type(path);
    send_headers(fd, "200 OK", ctype, len);
    (void)write(fd, buf, len);
    free(buf);
}

static void handle_client(int fd) {
    char buf[4096];
    ssize_t r = read(fd, buf, sizeof(buf) - 1);
    if (r <= 0) return;
    buf[r] = '\0';

    char method[16] = {0};
    char path[1024] = {0};
    if (sscanf(buf, "%15s %1023s", method, path) != 2) {
        send_json(fd, "400 Bad Request", "{\"error\":\"bad request\"}");
        return;
    }

    const char *body = strstr(buf, "\r\n\r\n");
    if (body) body += 4; else body = "";

    /* API (new) */
    if (!strcmp(method, "GET") && !strcmp(path, "/api/status")) {
        char json[2048]; status_json(json, sizeof(json));
        send_json(fd, "200 OK", json);
        return;
    }
    if (!strcmp(method, "GET") && !strcmp(path, "/api/mode")) {
        char json[128]; snprintf(json, sizeof(json), "{\"mode\":\"%s\"}", g_mode);
        send_json(fd, "200 OK", json);
        return;
    }
    if (!strcmp(method, "POST") && !strcmp(path, "/api/mode")) {
        set_mode_from_body(body);
        char json[128]; snprintf(json, sizeof(json), "{\"ok\":true,\"mode\":\"%s\"}", g_mode);
        send_json(fd, "200 OK", json);
        return;
    }
    if (!strcmp(method, "POST") && !strcmp(path, "/api/reboot")) {
        send_json(fd, "501 Not Implemented", "{\"ok\":false,\"error\":\"reboot not wired for this platform\"}");
        return;
    }

    /* Compatibility with existing webui cgi-bin names */
    if (!strcmp(method, "GET") && !strcmp(path, "/cgi-bin/status")) {
        char json[2048]; status_json(json, sizeof(json));
        send_json(fd, "200 OK", json);
        return;
    }
    if ((!strcmp(method, "POST") || !strcmp(method, "GET")) && !strcmp(path, "/cgi-bin/reboot")) {
        send_json(fd, "501 Not Implemented", "{\"ok\":false,\"error\":\"reboot not wired for this platform\"}");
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
    if (argc > 2 && argv[2] && argv[2][0]) set_webroot(argv[2]);
    if (port <= 0) port = TDG_DEFAULT_PORT;

    signal(SIGINT, on_signal);
    signal(SIGTERM, on_signal);

    int s = socket(AF_INET, SOCK_STREAM, 0);
    if (s < 0) { perror("socket"); return 1; }
    int yes = 1;
    setsockopt(s, SOL_SOCKET, SO_REUSEADDR, &yes, sizeof(yes));

    struct sockaddr_in addr;
    memset(&addr, 0, sizeof(addr));
    addr.sin_family = AF_INET;
    addr.sin_addr.s_addr = htonl(INADDR_ANY);
    addr.sin_port = htons((uint16_t)port);

    if (bind(s, (struct sockaddr *)&addr, sizeof(addr)) < 0) { perror("bind"); close(s); return 1; }
    if (listen(s, 16) < 0) { perror("listen"); close(s); return 1; }

    fprintf(stderr, "%s daemon skeleton listening on 0.0.0.0:%d (webroot=%s)\n", TDG_NAME, port, g_webroot);
    while (g_running) {
        struct sockaddr_in caddr;
        socklen_t clen = sizeof(caddr);
        int c = accept(s, (struct sockaddr *)&caddr, &clen);
        if (c < 0) {
            if (errno == EINTR) continue;
            perror("accept");
            break;
        }
        handle_client(c);
        close(c);
    }
    close(s);
    fprintf(stderr, "%s daemon stopped\n", TDG_NAME);
    return 0;
}
