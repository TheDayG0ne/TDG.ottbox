#import "TDGAppliance.h"
#import "TDGRootViewController.h"

@implementation TDGAppliance

- (id)init {
    self = [super init];
    return self;
}

- (id)applianceInfo {
    /* TODO: fill BRAppInfo/keys for ATV3 BackRow. */
    return nil;
}

- (id)topShelfController {
    /* TODO: return BRTopShelfController subclass when wired to BackRow. */
    return nil;
}

- (id)controllerForIdentifier:(id)identifier args:(id)args {
    (void)identifier;
    (void)args;
    return [[TDGRootViewController alloc] init];
}

@end
