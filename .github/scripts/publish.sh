#!/usr/bin/env bash
# gh-pages ブランチを更新する。サイトのファイルはコピーするだけで、実行はしない。
#   publish.sh site    <コミット>          本番（ルート）を更新。プレビューは残す
#   publish.sh preview <コミット> <PR番号>  pr-preview-<番号>/ を更新
#   publish.sh remove  <PR番号>            pr-preview-<番号>/ を削除
#   publish.sh prune                       閉じたPRのプレビューをまとめて削除（GH_TOKEN が必要）
set -euo pipefail

mode=$1
cd "$(git rev-parse --show-toplevel)"
work=$(mktemp -d)
src="$work/src"
out="$work/out"
mkdir "$src"

extract() {
  git archive "$1" | tar -x -C "$src"
  rm -rf "$src/.github"
  # リンク先のファイルを誤って公開しないよう、シンボリックリンクは除く
  find "$src" -type l -delete
}

check_number() {
  [[ $1 =~ ^[0-9]+$ ]] || { echo "PR番号が不正です: $1" >&2; exit 1; }
}

case $mode in
  site)
    extract "$2"
    message="Deploy site: $2"
    ;;
  preview)
    pr=$3
    check_number "$pr"
    extract "$2"
    # 本番と同じドメインなので、学習記録とオフライン用キャッシュの名前を分ける。
    # 対戦サーバーのURL（//kindai-...）は変えない。
    find "$src" -type f \( -name '*.html' -o -name '*.js' \) -exec \
      perl -pi -e "s{(?<!//)kindai-}{pr$pr-kindai-}g; s{<head>}{<head><meta name=\"robots\" content=\"noindex\">}" {} +
    message="Deploy preview for #$pr: $2"
    ;;
  remove)
    pr=$2
    check_number "$pr"
    message="Remove preview for #$pr"
    ;;
  prune)
    message="Remove previews of closed pull requests"
    ;;
  *)
    echo "使い方: publish.sh site|preview|remove|prune ..." >&2
    exit 1
    ;;
esac

update_files() {
  case $mode in
    site)
      find . -mindepth 1 -maxdepth 1 ! -name .git ! -name 'pr-preview-*' -exec rm -rf {} +
      cp -R "$src/." .
      ;;
    preview)
      rm -rf "pr-preview-$pr"
      mkdir "pr-preview-$pr"
      cp -R "$src/." "pr-preview-$pr/"
      ;;
    remove)
      rm -rf "pr-preview-$pr"
      ;;
    prune)
      for dir in pr-preview-*/; do
        [[ $dir =~ ^pr-preview-([0-9]+)/$ ]] || continue
        state=$(gh pr view "${BASH_REMATCH[1]}" --repo "$GITHUB_REPOSITORY" --json state --jq .state)
        if [[ $state != OPEN ]]; then rm -rf "$dir"; fi
      done
      ;;
  esac
  touch .nojekyll
}

export GIT_AUTHOR_NAME="github-actions[bot]" GIT_COMMITTER_NAME="github-actions[bot]"
export GIT_AUTHOR_EMAIL="41898282+github-actions[bot]@users.noreply.github.com"
export GIT_COMMITTER_EMAIL="$GIT_AUTHOR_EMAIL"

# 別のPRの更新と重なったら、最新の gh-pages からやり直す
for attempt in 1 2 3 4 5; do
  if [[ -n $(git ls-remote --heads origin gh-pages) ]]; then
    git fetch --quiet --depth=1 origin gh-pages
    git worktree add --quiet --detach "$out$attempt" FETCH_HEAD
    first=no
  elif [[ $mode == remove || $mode == prune ]]; then
    echo "gh-pages がまだ無いので、何もしません"
    exit 0
  else
    git worktree add --quiet --detach "$out$attempt" HEAD
    first=yes
  fi

  pushd "$out$attempt" >/dev/null
  if [[ $first == yes ]]; then
    git checkout --quiet --orphan "gh-pages-new-$attempt"
    git rm -rfq .
  fi
  update_files
  git add -A
  if [[ $first == no ]] && git diff --cached --quiet; then
    echo "変更はありません"
    exit 0
  fi
  git commit --quiet -m "$message"
  if git push --quiet origin HEAD:refs/heads/gh-pages; then
    echo "$message"
    exit 0
  fi
  popd >/dev/null
  echo "ほかの更新と重なったので、やり直します（$attempt回目）"
  sleep $((attempt * 3))
done
echo "gh-pages を更新できませんでした" >&2
exit 1
