.PHONY: daemon onscreen package clean

daemon:
	$(MAKE) -C daemon host

onscreen:
	$(MAKE) -C onscreen

package:
	./scripts/package-deb.sh

clean:
	$(MAKE) -C daemon clean
	rm -rf dist
