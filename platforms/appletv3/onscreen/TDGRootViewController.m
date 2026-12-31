#import "TDGRootViewController.h"

@implementation TDGRootViewController {
    NSArray *_items;
}

- (id)init {
    self = [super init];
    if (self) {
        _items = @[
            @{ @"id": @"tv",       @"title": @"TV",       @"desc": @"M3U playlists / channel switching" },
            @{ @"id": @"player",   @"title": @"Player",   @"desc": @"Play stream URL" },
            @{ @"id": @"kiosk",    @"title": @"Kiosk",    @"desc": @"Loop video/stream/image folder + widgets" },
            @{ @"id": @"settings", @"title": @"Settings", @"desc": @"Network / screen / system settings" },
            @{ @"id": @"reboot",   @"title": @"Reboot",   @"desc": @"Reboot device (confirmation required)" },
            @{ @"id": @"about",    @"title": @"About",    @"desc": @"TheDayG0ne / TDG.ottbox / version / GitHub QR" }
        ];
    }
    return self;
}

- (NSArray *)menuItems {
    return _items;
}

- (void)activateItemAtIndex:(NSInteger)index {
    if (index < 0 || index >= (NSInteger)_items.count) return;
    NSDictionary *item = _items[(NSUInteger)index];
    NSLog(@"[TDG.ottbox] activate %@", item[@"id"]);
    /* TODO: wire to local API (tdg-ottboxd) and BackRow focus/UI. */
}

@end
