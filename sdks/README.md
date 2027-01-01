# SDKs / Toolchains (index)

Сводка SDK/тулчейнов по платформам TDG.ottbox. Большие SDK **не коммитим** в git; здесь — манифесты, ссылки и скрипты загрузки.

## Правило

- В git: `manifest`, ссылки, скрипты, мелкие патчи.
- В `/home/thedayg0ne/vip1003g_work/sdk/` (локально): скачанные SDK/исходники/toolchain-архивы.

## Публичные SDK/источники (можно скачать автоматически)

| Платформа | Что | Источник | Как |
|---|---|---|---|
| Infomir MAG (245/250/322/324) | MAG Software Portal / operator utilities | https://github.com/Nepose/MAG_Software_Portal | `./sdks/fetch-public.sh infomir` |
| Huawei EC6108V9 / Hi3798MV100 | HiSTBLinux SDK tree (SPC060) | https://github.com/07bug/HiSTBLinuxV100R005C00SPC060 | `./sdks/fetch-public.sh histb` |
| Huawei EC6108V9 / Hi3798MV100 | HiSTBLinux helper repo | https://github.com/glinuz/hi3798mv100 | `./sdks/fetch-public.sh histb` |
| SmartLabs SML-482 HD | Boot artifacts / research | https://github.com/sw3nlab/sml482hd | `./sdks/fetch-public.sh sml482` |
| SmartLabs SML-482 HD | Gentoo port / kernel notes | https://github.com/kilobyt1/sml482-gentoo | `./sdks/fetch-public.sh sml482` |
| Apple TV 3 | Theos + iOS SDKs + ldid | локальный манифест | `platforms/apple/appletv3/toolchain/fetch.sh` |
| VIP1003G / STi7105 | STLinux kernel + ST40 toolchain (локально) | repo/docs + local workdir | см. `platforms/motorola/vip1003g/sdk/manifest.md` |

## Полу-публичные / vendor / NDA

| Платформа | Что | Статус |
|---|---|---|
| SmartLabs SML-282/292 (STi7105) | STLinux SH4 toolchain / SmartLabs SDK | нужен STLinux toolchain; SDK операторский |
| SmartLabs SML-482 (BCM7230) | Broadcom STB SDK + stbgcc-4.5.3 | обычно под NDA; можно использовать generic mipsel toolchain для userspace |
| Amino AmiNET 110/125/130/130M/139/140 | Amino/STi SDK | legacy/NDA; требуется дамп/идентификация SoC |
| Zyxel STB-1001S | Zyxel/vendor SDK | нет публичного SDK; идентифицировать SoC |
| Sagemcom DIW387/DIW557 | Android TV BSP/vendor SDK | операторский/NDA |
| Intex 3400/3410 | vendor SDK | неизвестно; идентифицировать железо |
| Eltex NV series | vendor/operator SDK | частично NDA; Android NDK для app-слоя |

## Локальный layout (рекомендуется)

```text
/home/thedayg0ne/vip1003g_work/sdk/
  infomir/MAG_Software_Portal/
  histb/HiSTBLinuxV100R005C00SPC060/
  histb/hi3798mv100/
  smartlabs/sml482hd/
  smartlabs/sml482-gentoo/
  toolchain/st40/...
```

## Отдельные репозитории (сохранённые SDK)

- https://github.com/TheDayG0ne/tdg-sdk-mag-portal — Infomir MAG Software Portal (полное содержимое сохранено).
- https://github.com/TheDayG0ne/tdg-sdk-smartlabs-sml482 — SmartLabs SML-482 (`sml482hd` + `sml482-gentoo`).
- https://github.com/TheDayG0ne/tdg-sdk-hisilicon-histb — `HiSTBLinuxV100R005C00SPC060` (полный SDK залит частями/чанками, не одним огромным push).
- https://github.com/TheDayG0ne/tdg-sdk-hisilicon-hi3798mv100 — `glinuz/hi3798mv100` (полный SDK/дерево залито частями/чанками; 4 битых symlink-а в исходнике на `/root/...` пропущены).

Локальные полные клоны/копии также сохранены в `/home/thedayg0ne/vip1003g_work/sdk/`.

> Для больших деревьев использовать поэтапную заливку (batched commits/pushes по каталогам) и staging на диске с запасом места (не `/tmp` tmpfs).
