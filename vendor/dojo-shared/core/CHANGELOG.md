# core の変更履歴

書法の部品(`DojoCore`)。版番号の上げ方は `../CLAUDE.md`。タグは `core-v<版>`(例 `core-v0.1.0`)。

## 0.7.0(2026-11-28)
段階4a の前半(QUEUE T23)。和音の文脈(旋律音がその和音の何の音か)をコアへ移した。**規則の判定(GR・VL)は変わらない。** `roleOf` の戻り値が変わる(下)。

- `data/chord-qualities.json`: 各種類に `toneNames`(和声音の名前)、RH にある23種類(RH の22種類と `dim`)に `tensions`・`avoid` を足した。どれも「ルートからの半音数(文字列)→ 度数の名前」。中身は RH の `Q` の `ct`・`tn`・`av` そのまま(理論の判断は変えていない。名前の `#` も RH のまま)。RH に無い7種類(`5`・`7alt`・`9sus4`・`69`・`m69`・`m11`・`m11b5`)は `toneNames` だけで、名前は RH の付け方にならって付けた(`7alt` は R・3・♭7 など)
- `chord.js` の `roleOf(pitch, chord)`: 戻り値に `label`(度数の名前)を足し、`tensions`・`avoid` を引くようにした。`{ kind: 'ct'|'tn'|'av'|'nc', semi, label }`。和声音 → テンション → アボイドの順に見て、どれでもなければ `nc`(名前は半音数ごとの決まった名前。RH の `FALLBACK` と同じ)
  - **0.6.0 からの違い**: 0.6.0 は表にテンション・アボイドが無かったので `tn`・`av` を返さなかった。今は RH と同じに返す(例: Am7 の上の B は `nc` → `tn`「9」)
  - 調は見ない(書かれた調のまま)。RH の「C の枠」と、コードの無い所の階名(RH の `'un'`)は RH の側に残す(D16 #9)。RH の機能・度数の分析 `analyze` は移していない
- 確かめたこと(`core/test/rh-role-parity.test.js`。reharm-dojo が隣に無ければ飛ばす): 今のコアに RH を載せ、RH の `roleOf` とコアの `roleOf` が同じ役割・名前を返す。RH の全収録曲(11曲)の全音 × その時点の和音(原曲・ジャンルの土台・完成例。2,771音)、RH の全種類(23)× 12の根音 × 12の音(3,312通り)。RH の `Q` の `ct`・`tn`・`av` と種類表が同じ。表の1か所を壊すと3つとも落ちる

アプリ側の移し方(T24 RH): `src/` と `data/chord-qualities.js`・`.json` をコピーし直す。RH の `roleOf` は、コードがあればコアの `roleOf(音, {root, quality, bass})` の `kind`・`label` をそのまま使い、コードが無ければ今までどおり階名。`Q` の `ct`・`tn`・`av` は種類表の `toneNames`・`tensions`・`avoid` から作れる(`Q_ROLES` は消せる)。AD は種類表のデータだけを使うので、コピーし直す必要は無い(`ChordQualityTableTests` が見ない欄が増えただけ)

## 0.6.0(2026-11-28)
段階4の前半(QUEUE T19、D01・D02・D22(f))。コード名の部品を足した。**既存の関数の入出力と、規則の判定は変わらない**。

- `data/chord-qualities.json`: 正準のコード種類表(30種類)。`overview/chord-qualities.json` の案を、D22(f) の確認のとおりに移した(`5` を入れる、`7alt` は 0・4・10、11th 系・13 は9度を省いた形)。`data/chord-qualities.js` は `node tools/embed-data.mjs` で作る(D28 と同じ形)。項目は `id`(入力・データの英字の接尾辞)・`tones`・`aliases`・`display`(D02 の表示)など。`tensions`・`avoid` は任意の欄で、T23 で RH から移す
- `chord.js`(読み込み順は `pitch.js` の後ならどこでもよい。`data/chord-qualities.js` は `chord.js` の後):
  - Chord の形は `{ root: PitchClass, quality: '<種類表の id>', bass: PitchClass | null }`(review 4.2、D22(c))
  - `parseChord(str)`: 英字・記号(♭・♯)・括弧・別名(`CM7`・`C△7`・`C-7`・`Cø`・`C°` など)を受ける。分数コードは `/` の後ろが音名のときだけ(`C6/9`・`Cm/maj7` は種類)。ベースが根音と同じ音なら `bass: null`。読めなければ `null`
  - **`dim` は減3和音**(D01)。`dim7` は減7
  - `formatChord(c, { style })`: `'display'`(既定。`B♭7`・`Dm7(♭5)`・`F♯7(♯9)`・`B♭/D`)/ `'ascii'`(入力・データの形。`Bb7`・`Dm7b5`)
  - `chordTones(c)`(構成音の音高クラスの番号)・`roleOf(pitch, c)`(`{kind: 'ct'|'tn'|'av'|'nc', semi}`。表を引くだけで、`tn`・`av` は表に欄ができる T23 から)・`parseQuality`・`chordQuality`・`chordQualityIds`・`loadChordQualities`
- 確かめたこと(`core/test/rh-chord-parity.test.js`。reharm-dojo が隣に無ければ飛ばす): RH の `parseChord` が読むコード名は、コアも同じ根音・種類・ベースに読む。入力は、各アプリのデータの全コード名(`overview/tools/check-chords.py --tokens` が集めた RH 99・AD 55・VO 72・PH 29 種。`core/test/fixtures/chord-names.json`)、RH の収録曲の全コード名、種類表と RH の別名表の全接尾辞 × 根音 × 書き方(RH が読むもの 4,480 通り)。RH の `Q` の22の id はすべて種類表にあり、構成音も同じ
  - **意図した違い**: `dim` だけの表記(RH は `dim7`、コアは減3和音)。データの中では VO の `Ddim`・`Adim` だけ(VO はもともと減3和音の意味)。RH の収録曲には無い
  - コアだけが読む接尾辞(RH に無い種類・別名)はテストに一覧で書いた(`5`・`7alt`・`69`・`min7`・`°` など29)

アプリ側の移し方(T20 RH・T21 PH):
- `vendor/dojo-shared/core/` に `src/chord.js` と `data/chord-qualities.js`(と `.json`)をコピーし、`pitch.js` → `chord.js` → `data/chord-qualities.js` の順に読み込む
- RH: `Q` の id はそのまま種類表の id(保存はそのまま読める)。RH の `{root: 'B♭', q, bass?}` とは、`root`・`bass` を `formatPitchClass` / `parsePitchClass` で、`q` を `quality` で読み替える。**`dim` の入力は減3和音になる**ので、利用者の曲の `dim` を `dim7` に書き換える移行が要る(T20)
- 和声音・テンション・アボイド(RH の `ct`・`tn`・`av`)と RH の `roleOf` は、まだ RH に残す(T23)

(版は変えない追記)RH が 0.6.0 を取り込んだ(T20)ので、`rh-chord-parity.test.js` は、置き換える前の RH の `parseChord` との比較から、**今のコアに RH の `music.js` を載せた読み**の確かめに変えた(RH の読みがコアの読みを RH の形に直したものと同じ、RH が読まないのは RH の `Q` に無い種類だけ、収録曲とデータの RH の分がすべて読める)。置き換える前との比較の結果は上のとおり。

## 0.5.0(2026-11-28)
段階3b の前半(QUEUE T17、D27(a)(b))。**VL(tonal-4v)の判定が変わる。GR(strict-2v)の判定は1件も変わらない**(`core/test/gr-rules-parity.test.js` が変わらず通る)。

- `rules/motion.js`: `parallel`・`contrary` にパラメータ `caseFrom` を足した。`'arrival'`(既定。後の音程の種類で文言を選ぶ。今までどおり)/ `'both'`(1度→1度だけを `'unison'`、1度と8度が混ざるものは `'octave'`)
- `data/rulesets/tonal-4v`:
  - `parallel`・`contrary`: `caseFrom: 'both'`。1度の文言を「{upper}と{lower}が連続1度（同度）です」「…が反行で連続1度（同度）です」に(D27(a))
  - `hidden`: `prev` を `'notPerfect'` から `'notSameKind'` に(GR と同じ、教本の通常の定義: 同じ向きの動きで完全協和へ入り、前が同じ仲間の完全協和でないもの)。外声の5度→8度(D27(b))に加えて、**8度→5度も並達5度になる**
  - `augMel` の名前を「増2度・増4度・増5度と、解決しない減5度の旋律進行」に(判定は VL の側。T18)

**VL の判定が変わる点**(VL の記録 `test/baseline/examples.json` に対して。一覧は `core/test/vl-3b-changes.json`、10解答):
- 同度のまま並行する: 「連続8度」→「連続1度（同度）」(文言だけ。`manual/unison-parallel`・`ex5/shift-22`)
- 外声が5度→8度へ同じ向きに進みソプラノが跳躍する: `hidden`(並達8度)が新たに出る(`manual/fifth-to-octave-hidden` ほか5件)
- 外声が8度→5度へ同じ向きに進みソプラノが跳躍する: `hidden`(並達5度)が新たに出る(`ex2/shift-33`・`ex3/shift-33`・`ex4/shift-44`)
- 期待値は「正しい」側に更新した(`vl-rules-parity.test.js` は、記録との差がちょうどこの一覧になることを確かめる)。VL の記録を作り直すのは、作者の確認の後(T18)

アプリ側の移し方: GR は `src/` をコピーし直すだけ(判定は同じ)。VL は `src/` と `data/rulesets/tonal-4v.js`・`.json` をコピーし、変わる判定を作者が確認してから記録を作り直す(T18)。

## 0.4.1(2026-11-28)
速さだけの修正(QUEUE T14。GR の解答探索は候補ごとに判定するため)。入出力と判定は変わらない。

- `rules/motion.js`: 平行・反行・隠伏が、完全協和へ入る進行の一覧を1回の `judge` の中で共有する(今までは規則ごとに作り直していた)
- `rules.js`: 置き換える値(`{…}`)の無い文言は、そのまま返す
- GR の `analyze` 1回の時間(第3類、41スロット): 置き換え前 約29µs → 0.4.0 約47〜64µs → 0.4.1 約39µs

アプリ側の移し方: `src/` をコピーし直すだけ。

(版は変えない追記)`data/rulesets/<id>.js` は `node tools/embed-data.mjs` で `<id>.json` から作る(D28。`--check` で一致だけを確かめる。今ある2つと同じ出力)。

## 0.4.0(2026-11-28)
QUEUE T14(GR の取り込み)の準備。判定は変わらない。

- `data/rulesets/strict-2v.js`・`tonal-4v.js` を足した。`.json` と同じ中身を `<script>`・Worker の `importScripts`・Node の `require` で読める形にしたもの(core はネットワークに触れないので、ブラウザで JSON を fetch しない。作者の決定 2026-11-28)。`rules.js` の後に読み込むと `DojoCore.loadRuleset` で定義する。Node の `require` はデータをそのまま返す。**正本は `.json`**。直すときは両方を同じに直す(`core/test/rulesets.test.js` が一致を確かめる)
- `judge` の道具 `ctx.memo(key, make)`(1回の判定の中で規則どうしが計算を使い回す)。`rules/motion.js` の平行・反行・隠伏が、列ごとの完全協和の種類を使い回す(GR の解答探索は候補ごとに判定するため、速さのため)

アプリ側の移し方: 使う ruleset の `.js` を `vendor/dojo-shared/core/data/rulesets/` にコピーし、`rules/*.js` の後に読み込む(Worker なら `importScripts` にも)。0.3.0 からの入出力の変更はない。

## 0.3.0(2026-11-28)
段階3の前半(QUEUE T13)。規則エンジンと、声部対の規則6つ(7つの id)。読み込み順は `pitch.js` → `time.js` → `key.js` → `rules.js` → `rules/motion.js` → `rules/melodic.js`(`rules/` の2つは読み込むと規則を登録する)。

- `rules.js`: `registerRule`・`registeredRules`・`defineRuleset`・`loadRuleset`・`judge`・`grade`・`explain`
  - 判定の入力は **View** `{ voices: [{id, name, role}], columns: [{notes, attack}] }`(上の声部から順、列は時間順)。楽譜データ(`score.js`、段階7)ができるまでは、アプリがこの形を作る
  - 結果は **Issue** `{ rule, level: 'error'|'warn', refs: [{col, voice}], span: {from, to}, case, vars, msg, why, ruleset }`(review 4.2。`refs` は楽譜データができるまで列の番号で指す)。並び順に意味はない
  - `judge(view, ruleset, { levels, scope, lang, noteStyle })`。`levels` は段階だけを置き換える(GR の `levels`・VL の `cfg.sev` と同じ。`'off'` は出さない)
  - `loadRuleset` は Node では `core/data/rulesets/<id>.json` を読む。**ブラウザではアプリが JSON を渡す**(`loadRuleset(json)`。core はネットワークに触れないため)
  - `grade(issues, ruleset)` は ruleset の `points`(既定 1)を足す。GR の「3度・6度の連続」の累進と全体減点はアプリに残る
- `rules/motion.js`: `parallel`(`parallelPerfect`)・`contrary`(`contraryPerfect`)・`hidden`(`hiddenPerfect`)・`crossing`、`perfectKind`
- `rules/melodic.js`: `leap`(`melodicLeap`)・`ambitus`・`range`(`voiceRange`)
- `data/rulesets/strict-2v.json`(GR の「フックス厳格」)と `tonal-4v.json`(VL の既定)。どちらもアプリの**全規則**の段階・点数・名前を持ち、まだコアに無い規則は `"app": true`(judge は飛ばす)
- GR と VL の違いはパラメータで残した(D14、prep 5.4):

| 規則 | strict-2v(GR) | tonal-4v(VL) |
|---|---|---|
| `parallel`・`contrary` | `skipCrossed: true`(後の列で交差した組を除く) | 全6組、交差も見る |
| `hidden` | 前が同じ仲間の完全協和でなければ当てる(5度→8度も)、跳躍の条件なし、refs は前後4音、error | 外声だけ、前が完全協和でないときだけ、ソプラノが3半音以上、refs は後の2音、warn |
| `crossing` | 綴りの度数で比べる | 半音で比べる、全声部がそろったときだけ |
| `leap` | オクターヴ超を度数で測る、error | 半音で測る(13半音以上)、warn |
| `ambitus` | 対旋律の幅が10度を超える(旧 `range`)、warn | — |
| `range` | — | S 60–79・A 55–74・T 48–67(MIDI)、warn |

**判定は変えていない。** 確かめたこと(`node --test`):
- GR: `analyze` の6規則の結果(規則・段階・`cols`・見出し・説明)と同じ。`test/engine.test.js` の声部対の例7つ、「学ぶ」の模範例と悪い例(第1〜5類)、乱数の対旋律 2,400 通り(第1〜5類・上下・未入力・変化音・タイの切れ目。6規則とも数十〜数千回出る)、`lenient` の段階の置き換え(`core/test/gr-rules-parity.test.js`)
- VL: `test/baseline/examples.json` の全解答で、6規則の結果(規則・重さ・`cells`・文言)が既定・全部 error とも同じ(`core/test/vl-rules-parity.test.js`)
- 既知の怪しい挙動(D27 (a) 同度の並行を「連続8度」と言う、(b) 外声の5度→8度が `hidden` にならない)は**そのまま**移した。直すのは段階3b

アプリ側の移し方(T14・T15):
- `vendor/dojo-shared/core/` に `VERSION`・`CHANGELOG.md`・`src/`(`src/rules/` を含む)と、使う ruleset の `data/rulesets/<id>.json` をコピーする。`index.html` などの読み込みに `rules.js`・`rules/motion.js`・`rules/melodic.js` を足す
- ruleset の JSON をアプリが読んで `DojoCore.loadRuleset(json)` に渡す(fetch か、HTML への埋め込み。どちらにするかは各アプリで決める)
- 判定の入力の View を作る:
  - **GR**: 列 = スロット。声部は `above` なら `[対旋律, 定旋律]`、でなければ逆。`notes` は `valsOf` の値と `cf[slot.m]`(`{step: s, alter: a}` に読み替え)、`attack` は対旋律が `editable(slot)`、定旋律が `slot.b === 0`。対旋律の `role` は `answer`、定旋律は `given`
  - **VL**: 列 = 和音。声部は `S・A・T・B`(id はこのとおり。`range` の音域が id で引くため)、バスは `given`。`notes` は `toPitch` で読み替えた音
- Issue → アプリの形:
  - **GR**: `id` は旧 id に戻す(`contrary`→`antiparallel`、`leap`→`leapBig`、`ambitus`→`range`。ruleset の各項目の `legacyId`)、`lv` は `error`→`err`、`cols` は `refs` の `col` の重なりを除いた並び、`t` = `msg`、`x` = `why`。`levels` は新しい id に読み替えて渡す
  - **VL**: `sev` = `level`、`cells` = `refs` の `[col, 声部の番号]`、`msg` = `msg`、`where` はアプリが列から作る。並び順(和音ごと)はアプリが付け直す
- 判定の線引きは同じなので、取り込みの前後で GR の `node test/engine.test.js`、VL の `node --test`(`examples.json` は1文字も変えない)が通るはず

## 0.2.0(2026-11-28)
QUEUE T12(VL の音高の計算をコアに置き換える)で足りなかったもの。日本式の音名は VL(調の名前)と HA(`singing.html` の `JA_KEY`)が使う。

- `pitch.js`: `formatPitch`・`formatPitchClass` の `style` に `'ja'` を足した。ハ・ニ・ホ・ヘ・ト・イ・ロ、変化記号は前に付ける(嬰ヘ・変ロ・重嬰ハ・重変ロ)。`formatPitch` のオクターヴは数字のまま(`'変ホ4'`)
- `key.js`: `formatKey(key, { style: 'ja' })` は「変ロ長調」「嬰ヘ短調」
- 既存の関数の入出力・判定は変わらない(足しただけ。版の決まりで MINOR)

アプリ側の移し方: 0.1.0 からはそのままコピーし直すだけでよい。

## 0.1.0(2026-11-28)
段階1(QUEUE T08)。`core/src/` に最初の3ファイル。読み込み順は `pitch.js` → `time.js` → `key.js`(key.js は前の2つを使う)。

- `pitch.js`: 綴りつき音高 `{step, alter}`(C4=28、alter −2〜+2)とオクターヴの無い音名 `{letter, alter}`
  - `parsePitch`・`formatPitch`(`ascii`・`unicode`・`german`)・`parsePitchClass`・`formatPitchClass`
  - `toMidi`(C4=60)・`fromMidi(midi, ctx)`(綴りは `ctx.tones` → `ctx.key` → `ctx.prefer` の順で決める)
  - `samePitchClass`(異名同音を同じとみなす)・`sameSpelling`(文字と変化記号。オクターヴは見ない。VL の `same` と同じ)
  - `interval`・`intervalName`(ja・en)・`parseInterval`・`transpose`(綴りを保つ)・`motion`
  - **`interval` と `motion` は GR(gradus-dojo `js/engine.js`)の `interval`・`motion` から移した**。音高の形を GR の `{s, a}` から `{step, alter}` に読み替えただけで、計算と戻り値(`{d, dn, q, semi, perfect, cons}`、`'none'|'oblique'|'contrary'|'similar'`)は同じ。重増・重減も GR と同じく `'A'`・`'d'`。`intervalName` の ja は GR の `ivName` と同じ文字列。GR との一致は `core/test/gr-parity.test.js` で全組み合わせを比べる
- `time.js`: 有理数 `[n, d]`(`frac`・`add`・`sub`・`mul`・`div`・`cmp`・`eq`・`toNumber` など)、拍子(`meter`・`barLength`)、小節(`barPosition`・`barOf`・`beatOf`・`barStart`。拍子の変化の列にも対応)
- `key.js`: 調 `{tonic, mode}`(`parseKey`・`formatKey`・`keySignature`・`scaleOf(key, form)`・`leadingTone`・`degreeOf`・`transposeKey`・`keyAt`)。短音階の形 `natural`・`harmonic`・`melodic` は呼ぶ側が選ぶ
- まだ無いもの: `time.js` の `splitToNotatable`・`validateBars`、`key.js` の `modeOfFinal`(PLAN.md)

アプリ側の移し方(T09、GR): GR の `{s, a}` は `{step: s, alter: a}` に読み替える。保存形式(文字列 `'D4'`)は変えない。

## 0.0.0(2026-11-28)
- 骨組みだけ。`src/`・`data/`・`test/` は空。課題集は `tasks/README.md`(書き方)だけ

## 取り込み済みのアプリ
版を上げたら、下のアプリの確認手順を全部走らせる。

| アプリ | 取り込んだ版 | 確認手順 |
|---|---|---|
| GR | 0.4.1 | node test/engine.test.js(判定の記録 test/baseline/ との照合を含む)と 1280/390px の画面。版を上げたら core/test/gr-rules-parity.test.js も |
| VL | 0.5.0 | node --test(voice-leading-dojo 直下。test/baseline/examples.json は変えない)と 1280/480px の画面。版を上げたら core/test/vl-rules-parity.test.js も |
| RH | 0.6.0 | node --test と python3 tools/smoke.py(reharm-dojo 直下)と 1280/390px の画面。収録曲の全コードの役割(✓/✕)が前後で同じこと。版を上げたら core/test/rh-chord-parity.test.js も |
| AD | 0.6.0(`data/chord-qualities.json` だけ。Swift なのでコードは使わない) | scripts/test.sh(adlib-dojo 直下。ChordQualityTableTests が vendor/dojo-shared/core/data/ のコピーを読み、StandardLibraryReadingTests が収録20曲の読みを記録と比べる)。種類表を変えたらコピーし直し、Swift の書き写しも直す |
