/* Bare-metal SH4 hello for VIP1003G QEMU machine.
 * Writes to ST ASC TXBUF at 0xFD031004, polls STATUS at 0xFD031014.
 * Build as raw binary loaded at 0x0C800000 (P2 entry used by our loader).
 */
#define ASC_BASE   ((volatile unsigned int *)0xFD031000u)
#define ASC_TXBUF  (*(volatile unsigned int *)0xFD031004u)
#define ASC_STATUS (*(volatile unsigned int *)0xFD031014u)
#define STA_THE    (1u << 5)

static void putc(char c) {
    while ((ASC_STATUS & STA_THE) == 0) { }
    ASC_TXBUF = (unsigned int)(unsigned char)c;
}

static void puts(const char *s) {
    while (*s) {
        if (*s == '\n') putc('\r');
        putc(*s++);
    }
}

void _start(void) {
    puts("\nHello from VIP1003G (STi7105/SH4) bare-metal!\n");
    puts("UART TX is working.\n");
    for (;;) { __asm__ __volatile__("sleep"); }
}
