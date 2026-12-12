# 同梱・利用している他者の著作物

リハモ道場は、次のソフトウェアとフォントを使っています。それぞれの著作権は各権利者にあり、
各ライセンスに従って利用しています。これらは LICENSE の「All rights reserved」の対象外です。

## 同梱しているもの（`vendor/`）

| 名前 | 用途 | 権利者 | ライセンス | ライセンス文 |
|---|---|---|---|---|
| VexFlow 5.0.0 | 楽譜の描画（`vendor/dojo-shared/engrave/vendor/vexflow-bravura.js`。道場シリーズの共有部品 dojo-shared の engrave/） | VexFlow contributors、Mohit Muthanna Cheppudira | MIT License | `vendor/dojo-shared/engrave/vendor/VEXFLOW-LICENSE` |
| Bravura 1.392 | 楽譜の記号のフォント（VexFlow の `vexflow-bravura.js` に埋め込み） | Steinberg Media Technologies GmbH | SIL Open Font License 1.1 | `vendor/dojo-shared/engrave/vendor/BRAVURA-LICENSE.txt` |
| Academico 0.902 | 楽譜の文字のフォント（同上） | Steinberg Media Technologies GmbH | SIL Open Font License 1.1 | `vendor/dojo-shared/engrave/vendor/ACADEMICO-LICENSE.txt` |
| [TinySoundFont](https://github.com/schellingb/TinySoundFont) v0.9(改変あり。adlib-dojo の改変: 16 bit の波形をそのまま持つ) | 音を鳴らす音源(wasm にした `vendor/dojo-shared/audio/assets/synth-1.wasm`。道場シリーズの共有部品 dojo-shared の audio/) | Bernhard Schelling(SFZero を元にする: Steve Folta) | MIT License | `vendor/dojo-shared/audio/assets/TinySoundFont-LICENSE.txt` |
| [GeneralUser GS](https://schristiancollins.com/generaluser.php) v2.0.3(抜き出し版) | 音色(`vendor/dojo-shared/audio/assets/dojo-basic-2.sf2`: ピアノ・エレピ・アコースティックベース・ドラムの基本。このアプリが使うのはピアノ・エレピ・アコースティックベース) | S. Christian Collins | GeneralUser GS License v2.0(商用を含め自由に使える。改変・同梱も可) | `vendor/dojo-shared/audio/assets/GeneralUser-GS-LICENSE.txt` |

- GeneralUser GS のライセンス文には、一部のサンプルの出所を作者が完全には確かめられていない旨が書かれています(抜き出しても変わりません)。
- フォントのライセンス文は、VexFlow のフォント集（https://github.com/vexflow/vexflow-fonts ）に含まれるものです。
- SIL Open Font License では、フォントをソフトウェアに同梱して配布・販売できます。フォントだけを単体で売ることはできません。
  また、改変したフォントに "Bravura"・"Academico" の名前を使うことはできません。

## 外部から読み込んでいるもの（同梱していない）

| 名前 | 用途 | 提供元 | ライセンス |
|---|---|---|---|
| Zen Kaku Gothic New | 本文のフォント | Google Fonts | SIL Open Font License 1.1 |
| Barlow Condensed | コード名のフォント | Google Fonts | SIL Open Font License 1.1 |

アプリとしてフォントを同梱して配布するときは、これらのライセンス文も `vendor/` に加えること。

## コード名のフォント（同梱。`vendor/dojo-shared/ui/fonts/`）

コード名の字体（⚙の「コード名」で選ぶ。D81、QUEUE T107）に使う。どれも SIL Open Font License 1.1 で、ファイルに手を加えていない。出どころは `vendor/dojo-shared/ui/fonts/SOURCES.md`。

| 名前 | 用途 | 権利者 | ライセンス文 |
|---|---|---|---|
| Barlow Condensed（500・600・700） | コード名の字（既定の組） | The Barlow Project Authors | `vendor/dojo-shared/ui/fonts/BarlowCondensed-OFL.txt` |
| Leland Text | コード名の ♭・♯・°・ø（既定の組） | MuseScore BVBA（予約名 Leland） | `vendor/dojo-shared/ui/fonts/Leland-OFL.txt` |
| MuseJazz Text | 手書きの組の字と記号 | Torsten Hämmerle・Abraham Lee | `vendor/dojo-shared/ui/fonts/MuseJazzText-OFL.txt` |
| Finale Jazz Text・Finale Jazz | 手書き（Finale）の組の字と記号 | MakeMusic（予約名 Finale・Jazz など） | `vendor/dojo-shared/ui/fonts/Finale-OFL.txt` |

## アイコン

アプリのアイコン（`icons/`）は道場シリーズのために作ったもの。コード名の字は DejaVu Sans Bold（Bitstream Vera License。字の形を図形にして SVG に描き込んだ。フォントは同梱していない）。

## 1つの HTML にまとめた版

`tools/single-file.py` で作る版は、VexFlow を jsDelivr（CDN）から読み込み、フォントを同梱しません。

## 収録曲の権利の状態

旋律だけを収めています（歌詞は収めていません）。いずれも日本と米国の両方で著作権の保護期間が終わったものです(「ブルース(練習用オリジナル)」は 2026-12-06 に外しました)。

| 曲 | 作者 | 状態 |
|---|---|---|
| きらきら星 | フランス民謡 | 公有 |
| 歓喜の歌 | L. v. ベートーヴェン（1827年没） | 公有 |
| ジングルベル | J. ピアポント（1893年没） | 公有 |
| 聖者の行進 | 黒人霊歌 | 公有 |
| ハッピーバースデー | P. & M. ヒル（"Good Morning to All"、1893年） | 公有（米国では2016年の和解で確定） |
| 赤とんぼ | 山田耕筰（1965年没） | 公有（日本は2015年末で満了。米国は1927年の出版から95年で満了） |
| アメイジング・グレイス | 伝承曲 "New Britain" | 公有 |
| きよしこの夜 | F. X. グルーバー（1863年没） | 公有 |
| グリーンスリーブス | イングランド民謡(16世紀末に記録された旋律) | 公有 |
| 世の人忘るな | イングランド民謡 | 公有 |
| Tea for Two | V. ユーマンス（1946年没） | 旋律は公有（日本は戦時加算を含めても2007年ごろに満了。米国は1924年の出版で2020年に満了）。作詞（I. シーザー、1996年没）は日本でまだ保護されているので、歌詞は収めない |
