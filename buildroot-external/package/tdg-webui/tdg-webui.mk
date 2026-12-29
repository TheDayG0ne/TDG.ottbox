################################################################################
#
# tdg-webui
#
################################################################################

TDG_WEBUI_VERSION = 0.1.0
TDG_WEBUI_SITE = $(BR2_EXTERNAL_TDG_OTTBOX_PATH)/../webui
TDG_WEBUI_SITE_METHOD = local

define TDG_WEBUI_INSTALL_TARGET_CMDS
	$(INSTALL) -d $(TARGET_DIR)/www
	cp -r $(@D)/* $(TARGET_DIR)/www/
endef

$(eval $(generic-package))
