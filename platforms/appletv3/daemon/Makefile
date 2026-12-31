CC ?= cc
CFLAGS ?= -O2 -Wall -Wextra -std=c11
LDFLAGS ?=
TARGET = tdg-ottboxd
SRC = main.c

all: $(TARGET)

$(TARGET): $(SRC)
	$(CC) $(CFLAGS) -o $@ $(SRC) $(LDFLAGS)

host: $(TARGET)

clean:
	rm -f $(TARGET)

.PHONY: all host clean
