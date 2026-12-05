# リハモ道場（Reharm Dojo）— 作業の手引き

メロディにコードを付ける練習（伴奏付け）と、コードを付け替える練習（リハモ）のためのブラウザ用アプリ。
ジャズ・ポップスのコードネームで考える。利用者は日本語話者で、画面の文言はすべて日本語。

- リポジトリ：`cellish/reharm-dojo`（公開先は GitHub Pages）
- ビルドなし。`index.html` を開けば動く。フレームワークも npm 依存もない。
- 現状は `STATUS.md`、未完了の作業・未決は `PLAN.md`、設計の決定は `docs/DESIGN.md` にある。**計画にない機能は足さない。**

## 役割の分担

このプロジェクトは、計画・実装・確認を別のモデルが担当する（2026-11-25 から当面、Fable は使わない）。

| 役割 | すること |
|---|---|
| 計画（主に Opus） | `PLAN.md` に、項目ごとの仕様と受け入れ条件を書く。 |
| 実装（Opus か Sonnet） | `PLAN.md` の項目を上から順に実装する。1項目＝1コミット。 |
| 確認（計画担当） | コミットごとの差分を、受け入れ条件と理論の正しさに照らして見る。 |

実装担当の決まり：

- 仕様で迷ったら、推測で進めず、`PLAN.md` の「未決」に項目の記号と質問を書いて次の項目へ進む。
- 理論にかかわる判断（コードの機能、アボイド、提案するコードの中身）を計画から変えない。変えたほうがよいと思ったら「未決」に書く。
- 項目を終えたら、その項目の実装メモ（変えた関数、確かめたこと、気づいた点）をコミットメッセージの本文に数行で残す。確認担当はそこから読む。

## 文書の決まり

- 役割分担は親フォルダの `DOCS-POLICY.md`。`STATUS.md`（現状・上書き）、`PLAN.md`（未完了の作業・未決の全件）、`docs/DESIGN.md`（設計の決定と段階ごとの仕様。設計が変わったときだけ書き換える）。
- 同じことを複数の文書に書かない。進み具合の記録は git に任せる。
- 計画のための文書を、ほかに作らない（`docs/INVENTORY.md` は中身の一覧で、計画ではない）。

## 確かめ方（コミットの前に必ず）

```
node --test                 # 理論・再生の音の列・音色などのテスト（test/*.test.mjs）
python3 tools/smoke.py      # 全曲・両モード・全ステップを開き、提案の適用と Undo を試す
```

- どちらも通らないコミットは作らない。
- `tools/smoke.py` は Playwright（Python）と Chromium が要る。使えない環境では、その旨を実装メモに書く。
- 理論のコード（`js/music.js` `js/theory.js`）を変えたら、テストを足す。
- 再生する音の列（`js/playback.js`）を、音を変えないつもりで直したら、`node tools/playback-compare.mjs --base <前の版>`（全曲×7スタイル×2調の前後比較。`--mutate` で型の値を1つ崩すと落ちることも確かめられる。一部のスタイルだけを変えたときは `--except jazz` などで残りが変わらないことを示す）。
- 再生する音の列を変えたら、dojo-shared の `node --test` も走らせる(core のテストが RH の実物を読む。`tools/a10/rh-check.mjs`)。
- 見た目を変えたら、スクリーンショットを撮って自分の目で確かめる（幅 1280px と 480px）。

## ファイル構成

スクリプトは `<script src>` で順に読み込む普通のスクリプトで、トップレベルの `const`／`function` を全ファイルで共有する。
読み込み順: 書法コア(`vendor/dojo-shared/core/` の `src/pitch.js` → `src/time.js` → `src/key.js` → `src/chord.js` → `data/chord-qualities.js` → `src/playback.js` → `src/score.js`) → 浄書の部品(`vendor/dojo-shared/engrave/` の `vendor/vexflow-bravura.js` → `src/geo.js` → `src/engrave.js`) → UI 基盤(`vendor/dojo-shared/ui/` の `src/i18n.js` → `src/bind.js` → `src/store.js` → `src/pwa.js`) → `js/songs.js` → … → `js/guide.js` → 音源(`vendor/dojo-shared/audio/` の `src/schedule.js` → `src/osc.js` → `src/audio.js`。`src/worklet.js` は音源が読む) → `js/playback.js` → `js/audio.js` → `js/app.js`。
`vendor/dojo-shared/ui/src/theme.js` だけは `<head>` で読み、描く前にテーマを決める（ちらつかないように）。
モジュール（import/export）ではない。**読み込み順が依存関係**なので、`index.html` の順を変えない。

| ファイル | 中身 |
|---|---|
| `js/songs.js` | 収録曲 `SONGS`。旋律は小節ごとの文字列、コードは小節線で区切った文字列。コースのデータ：お題 `COURSES`（曲 → 入門 `basic`・ジャンル・伴奏付け `harm`）、ジャンルの土台 `BASIC_FOUNDATION`、完成例 `COURSE_FINALS`。 |
| `js/music.js` | 音名、コードの種類 `Q`（使う種類の id は `Q_IDS`。名前・表示・和声音・テンション・アボイドは書法コアの種類表）、コード名の読み取り `parseChord`（書法コアの `parseChord` の包み）、移調（`xp`、`setKey`、`sym`、`droot`、`dnote`）。 |
| `js/theory.js` | 旋律とコードの判定（`roleOf`＝書法コアの `roleOf` の包み。コードの無い所の階名だけ独自、`rolesFor`、`verdict`、`isStrong`）、調と機能（`keyAt`、`analyze`）、提案（`techniques`、`harmSuggest`）。 |
| `js/state.js` | `state`、保存（`store.get/set/remove`。中身は UI 基盤の `DojoUI.createValue`。キーは `rehamo:` で始まる値ごとのキーのまま）、Undo（`save`、`histGo`）、枠の編集（`setChord`、`splitUnit`、`mergeNext`）。 |
| `js/score.js` | 楽譜。曲を楽譜データにする `songScore`、浄書の部品 `DojoEngrave` で1段を描く `engraveSystem`、重ね描き `vfSystem` と、全体の描き直し `render`。 |
| `js/guide.js` | 右のパネル。選択中の枠のバー、候補、「着地点から」（旧称：逆算）、2つのガイド（`guideHtml`＝伴奏付け、`rGuideHtml`＝リハモ）、コース（`courseHtml`、ジャンルの切り替えと土台 `genreBaseChords`）。 |
| `js/playback.js` | **再生する音の列(純粋)**。`voicing`、伴奏スタイル `STYLES` の7種のパターン(型のデータ `RH_PATTERNS`・`rhPattern`。並べて秒にするのは書法コアの `expandPattern`・`patternNotes`、名札の音は `rhResolve` が今の規則で答える。QUEUE T91。ジャズのベースだけは型の外で、曲全体のウォーキングの線 `jazzWalk`(`walkLine`。QUEUE D77・T97)を範囲の分だけ鳴らす)、`rangeEvents`(範囲の旋律・和音・ベースを `{t, midi, dur, vel, part}` の列に。`ending` のとき、曲の最後のコードを終わりの形に `endChord`・`fullVoicing`。QUEUE D78・T98)。時刻は範囲の頭から数えた秒。`test/playback.test.mjs` が、発振器の時代の `tone()` の呼び出しを記録した `test/fixtures/playback-golden.json` と同じ時刻・音高になることを確かめる。 |
| `js/audio.js` | `DojoAudio` の `player`(パート `mel`・`chord`・`bass`)への受け渡し。`playRange`(くり返しでないときは `ending` を渡す。再生の時計 `player.clock` に、1回目は始めた拍からの音、くり返しは `repeatRange` がその回の初めに作る範囲の頭からの音を、拍で渡す。継ぎ目に間が無い。QUEUE T91)、`replayBeats`(テンポ・スタイル・割合を変えたら今の拍から新しい時計で)、`stop`、メロディ/コードの割合 `setMix`、再生の音色(`TIMBRES`・`PART_TIMBRES`・`partTimbre`・`setTimbre`。QUEUE T111)、強弱(`evenVel`。音色がオルガンのパートだけ、その回の平均の強さにそろえる。QUEUE T117)、再生位置の印(原曲・比べる案のときも、いまの案の枠のうち再生中の拍のもの)、再生位置 `play.beat()`(時計の位置)。`test/audio.test.mjs` が、`DojoAudio` の代わりを入れて各パートに渡る設定を確かめる。 |
| `js/app.js` | 曲のメニュー、曲の入力、キー操作、凡例の用語説明、上部のメニュー(⚙・⋯・どこから・音量。`closeMenus`)、再生バー(`playFromBar`・`renderSrcSeg`。QUEUE T101)、起動。 |
| `vendor/` | 道場シリーズの共有部品のコピー（編集しない）。`vendor/dojo-shared/core/` は書法コア（下の「書法コア」）、`vendor/dojo-shared/engrave/` は浄書の部品（下の「浄書の部品」。VexFlow 5.0.0 はこの中）、`vendor/dojo-shared/audio/` は音源、`vendor/dojo-shared/ui/` は UI 基盤（下の「UI 基盤」）。 |
| `tools/single-file.py` | 1つの HTML にまとめる（Claude のアーティファクト公開用）。`<head>` のスクリプト（テーマ）はその場で取り込み、manifest とアイコンへのリンクは外す。 |
| `tools/storage-check.py` | 保存の比較（UI 基盤に載せ替える前の版 `a78f9a0` が作った保存と、`rehamo:*` の文字列が同じか。`test/fixtures/storage/`。`--old` で前の版でも開き直す）。保存にかかわる所を変えたら走らせる。 |
| `sw.js`・`manifest.webmanifest`・`icons/` | PWA（T70）。`sw.js` は設定 `self.DOJO_SW` だけで、中身は UI 基盤の雛形（ページ・JS・CSS はネットワーク優先、音源はキャッシュ優先、消すのは自分のキャッシュだけ）。**アプリのファイルを足したら `shell` に足し、公開のたびに `version` を上げる。** アイコンの元の絵は `icons/icon.svg`、PNG は `uv run --with playwright python tools/make-icons.py`。 |

## 設計の要点（壊しやすい所）

**1. 内部はすべて「C の枠」**
- 曲は読み込み時に C（短調は C マイナー）へ移される（`buildSong`）。分析も提案も C の枠で行う。
- 画面と音だけ、選んだ調へ移す（`xp`）。画面に出す名前は必ず `sym(c)`／`droot(name)`／`dnoteName(midi)` を通す。
- 音名は**綴り（文字と臨時記号）を保つ**。音高の番号から名前を作り直さない。新しい根音は `upIv(name, 文字数, 半音数)`、コードの上の音は `noteAbove(root, 半音数)` で作る。`MANUAL_ROOTS[pc]` は綴りの手がかりがないときだけ。
  - これを破ると、移調したときに F♭m7 や B♭♭ が出る（過去に起きた）。

**2. コードの枠（セル）**
- `state.chords` は `{s, l, root, q, bass?, tech?}` の並び。`s` は開始拍、`l` は長さ（拍）。枠は小節をまたがない。
- `root` が `null` の枠は「未設定」（伴奏付けモード）。
- 原曲は `song.orig`。`origAt(i)` は枠 `i` の位置の原曲コード。
- 編集のあとは必ず `save()` を呼ぶ。**Undo の記録は `save()` の中**で行っている。続けて複数の編集をするときは、最後に1回だけ呼ぶ（`splitUnit(i, true)` の例）。

**3. 調と機能**
- 分析は「その場所の調」で行う。`keyAt(拍)`／`keyOfCell(i)` が `{tonic, pc, minor}` を返す。ふだんは曲の調、転調区間（`song.regions`。曲データでは `keys:[[開始小節, 終了小節, 主音, "major"|"minor"]]`）ではその調。
- C を基準に書いたコードは `KC(K, "F", "m6")` でその調へ移す。`{root:"F", q:"m6"}` を直接書かない。
- `analyze(c, K, next)` がコードの正体を返す：`kind` は `dia`（ダイアトニック。`fn` が T/S/D）、`sec`（セカンダリードミナント）、`bor`（借用）、`sub`（裏コード）、`dim`、`other`。**根音だけで機能を決めない。**

**4. 提案は1か所**
- リハモの提案はすべて `techniques(i)` が作る。ガイドの各ステップも「置き換え候補」タブも、ここから `tech` で絞るだけ。
- 手法の名前と説明は `TECH`。ガイドのステップの並びは `RFLOW`（`"read"`、`TECH_ORDER` の各手法、`"review"`）。ステップは番号でなく id で判定する。
- 提案の形は3つ：`{tech, c, name}`（1枠）、`{tech, split:[前半, 後半], name}`（枠を2つに分ける。`null` はそのまま）、`{tech, cells:[{i, c}], name}`（複数の枠）。扱うのは `candItem`（表示）、`itemVerdict`（判定）、`applyItem`（適用）。

**5. ぶつかりの判定**
- 「骨格の音」＝枠の最初の音、強拍（1拍目。4拍子は3拍目も）の音、長い音（`isStrong`）。判定 `verdict` はこの音で決める。
- 順次進行で通り過ぎる短い音（`isPassing`）は数えない。
- 収録曲の原曲コードに ✕（`bad`）が出ないことを、テストで見ている。

**6. 楽譜**
- 音符・臨時記号・連桁・タイは浄書の部品 `DojoEngrave`（VexFlow）が置く。色分けした枠、度数、ベース行はアプリ側で重ねる（`vfSystem` の `svg()`）。
- 押した位置と枠の対応は、置かれた音符の x 座標から作る（`DojoEngrave.xAt`・`edgeAt`。楽譜データの位置は弱起の分ずれるので、曲の時刻に `song.pk` を足して渡す）。
- 1段は4小節（楽譜の欄が 600px 未満なら2小節）。どの段も同じ横幅にして、五線の大きさを揃えている。
- 曲に `pickupBar: true` があると(今は聖者の行進だけ。QUEUE T118)、弱起を1拍目が休符の完全な1小節として描き、それを含めて4小節ずつ段を作る(`padsPickup`)。描き方だけで、曲の時刻・小節の番号(弱起の小節は「0」。段の頭の番号は 4・8・12)・保存の枠・コースの参照・再生は変えない。楽譜データの位置は `start + 1小節`、`render` の `b0` は描く小節の番号(曲の小節は `b0-1`)。

## 書法コア(dojo-shared)
- 使っている版: **core 0.14.0**(`vendor/dojo-shared/core/VERSION`)。親フォルダの `dojo-shared/core/` からコピーしたもの。読み込むのは `src/pitch.js`・`src/time.js`・`src/key.js`・`src/chord.js`・`data/chord-qualities.js`・`src/score.js`(後ろの4つは浄書の部品が使う)・`src/playback.js`(伴奏の型。core 0.14.0 から)。
- コード名の読み取り・表示の名前・種類の id はコア(正準のコード種類表)。`Q` の id はすべてコアの表の id で、保存は id で持つ。コアにあってもこのアプリの `Q_IDS` に無い種類(`7alt`・`69` など)は「使えないコード」。
- 旋律音の役割(和声音・テンション・アボイド・非和声音と度数の名前)はコアの `roleOf`(core 0.7.0 から)。和音と音は「C の枠」のまま渡す(コアは調を見ない)。
- `dim` は減3和音、`dim7` は減7(D01)。前の版で入力した自分の曲(`rehamo:songs`)の `dim` は、起動時に一度だけ `dim7` に書き換える(`migrateCustomSongs`。曲に `chordsV: 2` を付ける)。
- **コアのコピーは直接編集しない。直すときは `dojo-shared` で直して版を上げ、コピーし直す。**
- 取り込み直す手順: `dojo-shared/core/` の `VERSION`・`CHANGELOG.md`・`src/`(`src/rules/` を含む)・`data/chord-qualities.js` と `.json` を `vendor/dojo-shared/core/` に上書きでコピー → 新しく読み込むファイルがあれば `index.html` とテスト(`test/*.mjs` の読み込み)に足す → `node --test`・`python3 tools/smoke.py`・画面の確認。コピーとアプリの変更は、dojo-shared の変更とは別のコミット。

## 浄書の部品(dojo-shared engrave)
- 使っている版: **engrave 0.1.0**(`vendor/dojo-shared/engrave/VERSION`。段階6、QUEUE T55)。設計は親フォルダの `dojo-shared/engrave/docs/DESIGN.md`。
- `songScore()` が曲を楽譜データ(Score)にする: 1声部 `m`、綴りは `dnote`、弱起は拍子の `pickup`(位置は `start + 弱起`)、調号は表示の調、ト音記号に固定(D50)。`engraveSystem` が `layout: 'beats'` などの opts と、音ごとの色(和音に対する役割)を `style` で渡す。
- **コピーは直接編集しない。** 取り込み直したら、dojo-shared の `engrave/tools/parity/` の RH の比較と、前後のスクリーンショットの比較(`overview/tools/pixdiff.py`)、`node --test`・`python3 tools/smoke.py` を走らせる。dojo-shared の `engrave/CHANGELOG.md` の「取り込み済みのアプリ」の RH の行も直す(別のコミット)。

## 曲データの決まり

- **旋律は出典から書き起こしたものだけ**を入れる。記憶や推測で旋律を作らない。出典は曲データのコメントに書く。
- 収めるのは、日本と米国の両方で著作権の保護期間が終わった旋律だけ（日本の戦時加算も考える）。
- 音は `E4`（4分）、`E4:2`（2分）、`E4:0.5`（8分）、`E4:1/3`（3連符）、`r`（休符）、`~`（タイ）。1小節の拍数を合わせる。

## 文言の決まり

- 画面の文は「です・ます」で、短く。専門用語は初めて出る所で一言説明するか、用語説明（凡例の仕組み）につなぐ。
- 既存の用語を使う：枠、骨格の音、和声音、テンション、アボイド、非和声音、機能（T・S・D）、度数、置き換え候補、着地点、案（A案・B案…）。タブ名は「着地点から」（旧称の「逆算」は使わない）。新しい呼び名を作らない。
- コードの中のコメントは英語で、「なぜそうしているか」を書く。

## コミットと公開

- コミットメッセージは英語。件名は命令形で50文字以内を目安、末尾にピリオドを付けない。詳細は1行空けて本文に、72文字程度で折り返す。本文に箇条書きで要点。
- 作業は `dev` ブランチで行う（下の「ブランチと公開」）。
- push は、利用者が頼んだときだけ。
- **最新版は、必ず利用者の Mac の `/Users/jun/git/8-claude/music-dojo/reharm-dojo` にも置く**（利用者の決まり）。コミットしたら、push するかどうかによらず、その git に取り込む（Mac とつながっていないときは、そのことを利用者に伝える）。
- Claude のアーティファクト版（「リハモ道場」）は、`python3 tools/single-file.py out.html` で作った1ファイルを公開する。こちらは計画担当の会話で行うので、実装担当は触らない。

## 音源(dojo-shared audio)
- 使っている版: **audio 0.5.0**(`vendor/dojo-shared/audio/VERSION`)。基本のセット(`dojo-basic-1.sf2`)だけ。追加のセット(チャーチオルガン。VL 用)と合成の音色は使わない。設計は親フォルダの `dojo-shared/audio/docs/DESIGN.md`。
- パート: `mel`・`chord`・`bass`。音色は⚙の「再生の音色」でパートごとに選ぶ(QUEUE T111): 旋律と和音はピアノ(0)・エレピ(4)・オルガン(共通の音源の合成 `ha-organ`。ファイルは要らない)、ベースはピアノ・ウッドベース(32)。既定は3つともピアノ(作者の決定 2026-12-05)。保存は `rehamo:timbre`(`{mel, chord, bass}`。選んだときだけ書く。知らない値はピアノ)。和音とベースが同じピアノなので、同時に鳴るベースの音と同じ高さの和音の音は1オクターヴ上げる(上に同じ音があれば省く。`js/playback.js` の `apartFromBass`。テストあり)。和音の積み方は作者の原則(QUEUE D76): ベースがあるときは伴奏をルートレスに(分数コードは和音の側にルートを残す)、ベースが無い伴奏だけのときはルートを含める(`voicing` の `withBass`。今のスタイルはどれもベースあり)。音量は `PART_VOL`、音色は `partSetting`、メロディ/コードのスライダーは `setMix`(`setPart` は設定を丸ごと置き換え、program を書かないとピアノになるので、音量を変えるときも音色を一緒に渡す。2026-12-05 まで渡しておらず、和音とベースもピアノで鳴っていた。`test/audio.test.mjs` と smoke.py が確かめる) がパートの音量に掛ける(ベースはコード側)。ドラムは、今のアプリに無いので足していない。
- 再生の時計(audio 0.5.0 の `src/clock.js`。`index.html` で `audio.js` の前に読む): 音は `rangeBeats` で拍にして渡す。時計は終わりの拍 `b1` で音を渡すのをやめるので、どの音も `b1` より前に始まること(`test/playback.test.mjs`)。時計の載せ替えで変わった時刻は `node tools/clock-timing.mjs`(1回目は同じ、くり返しの継ぎ目の間が無くなった)。
- 起動の 1.5 秒後に `player.prefetch()`(データ節約と `file://` では読まない)。`sw.js` が `assets/` を別のキャッシュ `reharm-audio` にキャッシュ優先で持つ(初めて鳴らしたときに入れる)。SoundFont を使えない所(`file://`・Claude 上のページ・読み込みの間)は `DojoAudio` の発振器で鳴る。
- コードの音の左右の広がり(旧版は和音の音ごとに ±0.24)は、DojoAudio がパートごとの定位なので引き継いでいない。
- 取り込み直す手順: `dojo-shared/audio/` の `VERSION`・`CHANGELOG.md`・`src/`・基本のセットの `assets/` を `vendor/dojo-shared/audio/` に上書きでコピー(古い名前のファイルは消す) → `node --test`・`python3 tools/smoke.py`・ブラウザで各スタイルの再生・ループ・止める。dojo-shared の `audio/CHANGELOG.md` の「取り込み済みのアプリ」の RH の行も直す(別のコミット)。

## UI 基盤(dojo-shared ui)
- 使っている版: **ui 0.9.0**(`vendor/dojo-shared/ui/VERSION`。`src/`(js と css)・`fonts/` と `VERSION`・`CHANGELOG.md` を写す)。コード名は `DojoUI.chordName`(QUEUE T107): 文字列は `sym(c)`(dim の書き方は⚙の選択。`js/music.js`)、HTML に入れるときは `symH(c)`(`<span class="dojo-cn">` で字体と ♭・♯・°・ø を組む)、書き出し(コピー)は `symText(c)`(いつも文字の書き方)。⚙の「コード名」の欄は `section()`、dim を変えたら `render()`。2026-12-02 に載せ替えた(QUEUE T70、D56 の4番目)。右上の⚙は歯車の絵(ui 0.7.0 の `.dojo-gear`、「使い方」と同じ 38px の正方形。T113)。⚙・⋯・どこから・音量のメニューは `DojoUI.menu`(ui 0.3.0。この道場の T101 の作りを部品にしたもの、T79)。見た目は `menu.css` に、色の変数 `--dojo-menu-*` を `css/style.css` で入れる。
- 保存: `js/state.js` の `store`(上の表)。前の版の自分の曲の `dim` → `dim7` の移行(`migrateCustomSongs`)はそのまま。テスト(`test/*.mjs`)は state.js の前に `vendor/dojo-shared/ui/src/store.js` を読む。
- 配色: 右上の⚙の中の「配色」(`DojoUI.theme`、キー `dojo.reharm.theme.v1`。D54)。楽譜の色は描くときに CSS から読んで段ごとに作り置くので、テーマが変わったら `vfCache` を捨てて `render()` する(`index.html` の最後のスクリプト)。
- 言語: 仕組みだけで日本語のみ(D53)。sw.js の登録は `DojoUI.registerSW('./sw.js')`(https のときだけ)。
- 取り込み直す手順: `dojo-shared/ui/` の `VERSION`・`CHANGELOG.md`・`src/*.js` を上書きでコピー → `sw.js` の `version` を上げる → `node --test`・`tools/smoke.py`・`tools/storage-check.py`、ブラウザで配色・保存・オフライン。dojo-shared の `ui/CHANGELOG.md` の「取り込み済みのアプリ」の RH の行を直す(別のコミット)。

## ブランチと公開(D25)
- 作業は `dev` ブランチで行う。`main` は公開中の版だけにする。`main` への取り込みと push は作者が頼んだときだけ。
- 公開のたびに版のタグ(`v1.3.0` など)を打つ。問題が出たら直前のタグに戻す。
- 保存データ(localStorage など)の移行は新しいキーに書き、古いキーは消さずに残す(古い版に戻しても壊れないように)。

## ドキュメント更新
- 作業の終わりに STATUS.md を上書き更新（50行以内、updated を更新）
- 完了した作業は PLAN.md から削除し、STATUS の「実装済み」に要約
- 外部素材を追加・削除したら THIRD_PARTY_NOTICES.md を更新
- OS・ブラウザ対応が変わったら STATUS の os: と対応状況を更新（未確認を「対応」と書かない）
- 詳細方針は道場シリーズ親フォルダの DOCS-POLICY.md を参照
