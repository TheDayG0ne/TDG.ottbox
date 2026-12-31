# Theos skeleton for Apple TV 3 (jailbroken, iOS 6.1 / armv7).
# Requires: Theos + ATV3 SDK/private headers (BackRow/AppleTV.framework).

TARGET := appletv:clang:6.1
ARCHS := armv7
INSTALL_TARGET_PROCESSES = AppleTV

include $(THEOS)/makefiles/common.mk

BUNDLE_NAME = TDGottboxATV3
TDGottboxATV3_FILES = TDGAppliance.m TDGRootViewController.m
TDGottboxATV3_INSTALL_PATH = /Applications/AppleTV.app/Appliances
TDGottboxATV3_FRAMEWORKS = Foundation UIKit
TDGottboxATV3_PRIVATE_FRAMEWORKS = BackRow AppleTV

include $(THEOS_MAKE_PATH)/bundle.mk
