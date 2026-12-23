#!/bin/zsh

# 将本地文件更新到 SMB 共享目录中同名文件。
# 目标地址不保存在仓库中：通过环境变量传入，或写入同目录下未被版本控制的 .smb.env。
#   SMB_URL     必填，SMB 共享地址，形如 smb://<host>/<share>
#   SMB_MOUNT   可选，本地挂载点，默认 /Volumes/data_hdd

set -euo pipefail

SCRIPT_DIR="${0:A:h}"
SELF="${0:t}"
LOCAL_ENV="$SCRIPT_DIR/.smb.env"
if [[ -f "$LOCAL_ENV" ]]; then
  source "$LOCAL_ENV"
fi

SMB_URL="${SMB_URL:-}"
DEFAULT_MOUNT="${SMB_MOUNT:-/Volumes/data_hdd}"

usage() {
  echo "用法：$SELF <本地文件路径>"
  echo "示例：SMB_URL=smb://<host>/<share> $SELF ./dist/admin-share.html"
  echo "或在 $LOCAL_ENV 中配置 SMB_URL=..."
}

if [[ $# -ne 1 ]]; then
  usage
  exit 2
fi

if [[ -z "$SMB_URL" ]]; then
  echo "错误：未设置 SMB_URL。请通过环境变量传入，或写入 $LOCAL_ENV。" >&2
  usage >&2
  exit 2
fi

SOURCE="${1:A}"
if [[ ! -f "$SOURCE" ]]; then
  echo "错误：找不到本地文件：$1" >&2
  exit 1
fi

find_target_dir() {
  local candidate

  # 优先使用默认挂载目录。
  if [[ -d "$DEFAULT_MOUNT/nginx-html/html" ]]; then
    print -r -- "$DEFAULT_MOUNT/nginx-html/html"
    return 0
  fi

  # 如果同名挂载目录已存在（例如 /Volumes/data_hdd-1），也能找到。
  for candidate in /Volumes/data_hdd*(N); do
    if [[ -d "$candidate/nginx-html/html" ]]; then
      print -r -- "$candidate/nginx-html/html"
      return 0
    fi
  done

  return 1
}

TARGET_DIR="$(find_target_dir || true)"

if [[ -z "$TARGET_DIR" ]]; then
  echo "SMB 尚未挂载，正在打开：$SMB_URL"
  open "$SMB_URL"

  echo "请在弹出的窗口中完成登录/挂载，脚本最多等待 60 秒……"
  for ((i = 1; i <= 60; i++)); do
    TARGET_DIR="$(find_target_dir || true)"
    [[ -n "$TARGET_DIR" ]] && break
    sleep 1
  done
fi

if [[ -z "$TARGET_DIR" ]]; then
  echo "错误：未找到 SMB 目录。请先在 Finder 中连接：$SMB_URL" >&2
  exit 1
fi

FILENAME="${SOURCE:t}"
DESTINATION="$TARGET_DIR/$FILENAME"
TEMP_FILE="$TARGET_DIR/.${FILENAME}.tmp.$$"

cleanup() {
  rm -f -- "$TEMP_FILE"
}
trap cleanup EXIT INT TERM

echo "正在更新：$FILENAME"
echo "目标目录：$TARGET_DIR"

# 先写入临时文件，完成后在同一目录内替换，避免目标文件只写入一半。
cp -p "$SOURCE" "$TEMP_FILE"
mv -f "$TEMP_FILE" "$DESTINATION"

echo "更新完成：$DESTINATION"
