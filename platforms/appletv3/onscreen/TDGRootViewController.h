/*
 * TDGRootViewController - on-screen menu skeleton for Apple TV 3.
 *
 * Target UI:
 * - hidden menu opened by Menu key (project rule)
 * - sections: TV / Player / Kiosk / Settings / Reboot / About
 * - smooth 60fps animations, remote-control navigation
 * - About: avatar, TheDayG0ne, TDG.ottbox, version, GitHub URL + QR
 */
#import <Foundation/Foundation.h>

@interface TDGRootViewController : NSObject
- (id)init;
- (NSArray *)menuItems;
- (void)activateItemAtIndex:(NSInteger)index;
@end
