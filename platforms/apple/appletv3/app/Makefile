# Theos application for Apple TV 3 / iOS 6.1 (armv7).
# Shows TDG.ottbox web interface fullscreen (Kodi-like dedicated interface).

TARGET := iphone:clang:9.3:6.1
ARCHS := armv7
INSTALL_TARGET_PROCESSES = TDGottboxATV3

include $(THEOS)/makefiles/common.mk

APPLICATION_NAME = TDGottboxATV3
TDGottboxATV3_FILES = main.m TDGAppDelegate.m TDGViewController.m
TDGottboxATV3_FRAMEWORKS = UIKit Foundation CoreGraphics
TDGottboxATV3_CFLAGS = -fobjc-arc

include $(THEOS_MAKE_PATH)/application.mk
