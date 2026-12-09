// Built-in songs. Melodies are written bar by bar in the key given by `src` (C when absent);
// chords are a bar-delimited string. Everything is moved to a C frame when a song is loaded.
// bpm: the song's default tempo (the author, 2026-12-05, QUEUE T117); songs without one start at DEFAULT_BPM.
// pickupBar: draw the pickup as a whole first bar that opens with a rest (QUEUE T118; js/score.js padsPickup).
// ---------- music data ----------
const SONGS = {
  twinkle:{ bpm:96, name:"きらきら星", bpb:4, slot:2,
    bars:["C4 C4 G4 G4","A4 A4 G4:2","F4 F4 E4 E4","D4 D4 C4:2","G4 G4 F4 F4","E4 E4 D4:2","G4 G4 F4 F4","E4 E4 D4:2","C4 C4 G4 G4","A4 A4 G4:2","F4 F4 E4 E4","D4 D4 C4:2"],
    chords:"C C | F C | F C | G7 C | C F | C G7 | C F | C G7 | C C | F C | F C | G7 C" },
  joy:{ bpm:104, name:"歓喜の歌", bpb:4, slot:2, origKey:"D", home:"C",
    // Beethoven's theme (A A' B A'), after the Red Herring transcription; bar 12 anticipates bar 13's first note
    bars:["E4 E4 F4 G4","G4 F4 E4 D4","C4 C4 D4 E4","E4:1.5 D4:0.5 D4:2","E4 E4 F4 G4","G4 F4 E4 D4","C4 C4 D4 E4","D4:1.5 C4:0.5 C4:2",
          "D4 D4 E4 C4","D4 E4:0.5 F4:0.5 E4 C4","D4 E4:0.5 F4:0.5 E4 D4","C4 D4 G3 E4~","E4 E4 F4 G4","G4 F4 E4 D4","C4 C4 D4 E4","D4:1.5 C4:0.5 C4:2"],
    chords:"C | G7 | C | C G | C | G7 | C | G7 C | G7 C | G7 C | G7 C | D7 G | C | G7 | C | G7 C" },
  jingle:{ bpm:146, name:"ジングルベル", bpb:4, slot:2,
    bars:["E4 E4 E4:2","E4 E4 E4:2","E4 G4 C4:1.5 D4:0.5","E4:4","F4 F4 F4:1.5 F4:0.5","F4 E4 E4 E4:0.5 E4:0.5","E4 D4 D4 E4","D4:2 G4:2",
          "E4 E4 E4:2","E4 E4 E4:2","E4 G4 C4:1.5 D4:0.5","E4:4","F4 F4 F4 F4","F4 E4 E4 E4:0.5 E4:0.5","G4 G4 F4 D4","C4:4"],
    chords:"C C | C C | C C | C C | F F | F C | D7 D7 | G7 G7 | C C | C C | C C | C C | F F | F C | G7 G7 | C C" },
  happy:{ bpm:84, name:"ハッピーバースデー", bpb:3, slot:3, pickup:"G4:0.75 G4:0.25",
    bars:["A4 G4 C5","B4:2 G4:0.75 G4:0.25","A4 G4 D5","C5:2 G4:0.75 G4:0.25","G5 E5 C5","B4 A4 F5:0.75 F5:0.25","E5 C5 D5","C5:3"],
    chords:"C | G7 | G7 | C | C7 | F | G7 | C" },
  akatombo:{ bpm:72, name:"赤とんぼ", bpb:3, slot:3, origKey:"E♭",
    bars:["G3:0.5 C4:0.5 C4:1.5 D4:0.5","E4:0.5 G4:0.5 C5:0.5 A4:0.5 G4","A4:0.5 C4:0.5 C4 D4","E4:2 r",
          "E4:0.5 A4:0.5 G4:1.5 A4:0.5","C5:0.5 A4:0.5 G4:0.5 A4:0.5 G4:0.5 E4:0.5","G4:0.5 E4:0.5 C4:0.5 E4:0.5 D4:0.5 C4:0.5","C4:2 r"],
    chords:"C | C | F | C | Am | F | G7 | C" },
  amazing:{ name:"アメイジング・グレイス", bpb:3, slot:3, pickup:"G4",
    // New Britain (Carrell & Clayton 1831), after folktunefinder #51109 (in G), moved to C
    bars:["C5:2 E5:0.5 C5:0.5","E5:2 D5","C5:2 A4","G4:2 G4","C5:2 E5:0.5 C5:0.5","E5:2 D5:0.5 E5:0.5","G5:3~","G5 r E5",
          "G5:2 E5:0.5 C5:0.5","E5:2 D5","C5:2 A4","G4:2 G4","C5:2 E5:1/3 D5:1/3 C5:1/3","E5:2 D5","C5:3~","C5:2 r"],
    chords:"C | C7 | F | C | C | C | G | G7 | C | C7 | F | C | C | G7 | C | C" },
  silent:{ name:"きよしこの夜", bpb:3, slot:3, src:"B♭", home:"B♭",
    bars:["F4:1.5 G4:0.5 F4","D4:3","F4:1.5 G4:0.5 F4","D4:3","C5:2 C5","A4:3","Bb4:2 Bb4","F4:2 r",
          "G4:2 G4","Bb4:1.5 A4:0.5 G4","F4:1.5 G4:0.5 F4","D4:2 r","G4:2 G4","Bb4:1.5 A4:0.5 G4","F4:1.5 G4:0.5 F4","D4:3",
          "C5:2 C5","Eb5:1.5 C5:0.5 A4","Bb4:3","D5:3","Bb4 F4 D4","F4:1.5 Eb4:0.5 C4","Bb3:3"],
    chords:"Bb | Bb | Bb | Bb | F7 | F7 | Bb | Bb | Eb | Eb | Bb | Bb | Eb | Eb | Bb | Bb | F7 | F7 | Bb | Bb | Bb | F7 | Bb" },
  tea:{ name:"Tea for Two", bpb:4, slot:2, src:"A♭", home:"A♭", keys:[[9,15,"C","major"]],
    bars:["Ab4:1.5 F4:0.5 G4:1.5 F4:0.5",
          "Ab4:1.5 F4:0.5 G4:1.5 Eb4:0.5",
          "G4:1.5 Eb4:0.5 F4:1.5 Eb4:0.5",
          "G4:1.5 Eb4:0.5 F4:1.5 Eb4:0.5",
          "Ab4:1.5 F4:0.5 G4:1.5 F4:0.5",
          "Ab4:1.5 F4:0.5 G4:1.5 Eb4:0.5",
          "C5:4~",
          "C5:4",
          "C5 C5:0.5 A4:0.5 B4 B4:0.5 A4:0.5",
          "C5 C5:0.5 A4:0.5 B4 B4:0.5 G4:0.5",
          "B4 B4:0.5 G4:0.5 A4 A4:0.5 G4:0.5",
          "B4 B4:0.5 G4:0.5 A4 A4:0.5 G4:0.5",
          "C5 C5:0.5 A4:0.5 B4 B4:0.5 A4:0.5",
          "C5 C5:0.5 A4:0.5 B4 G4",
          "E5:4",
          "Eb5:4",
          "Ab4:1.5 F4:0.5 G4:1.5 F4:0.5",
          "Ab4:1.5 F4:0.5 G4:1.5 Eb4:0.5",
          "G4:1.5 Eb4:0.5 F4:1.5 Eb4:0.5",
          "G4:1.5 Eb4:0.5 F4:1.5 Eb4:0.5",
          "Ab4:1.5 F4:0.5 G4:1.5 F4:0.5",
          "Ab4:1.5 F4:0.5 G4:1.5 Eb4:0.5",
          "Eb5:4~",
          "Eb5:3 r",
          "F5:1.5 F5:0.5 Eb5:1.5 Eb5:0.5",
          "Db5:1.5 Db5:0.5 C5:1.5 C5:0.5",
          "Eb5:1.5 Eb5:0.5 Db5:1.5 Db5:0.5",
          "C5:1.5 C5:0.5 Bb4:1.5 Bb4:0.5",
          "Ab4:1.5 F4:0.5 G4:1.5 F4:0.5",
          "Ab4:1.5 F4:0.5 G4 C5",
          "Ab4:4~",
          "Ab4:2 r:2"],
    chords:"Bbm7 Eb7 | Bbm7 Eb7 | Abmaj7 Db7 | Cm7 Bdim7 | Bbm7 Eb7 | Bbm7 Eb7 | Abmaj7 Bbm7 | Cm7 Dbmaj7 | Dm7 G7 | Dm7 G7 | Cmaj7 F7 | Em7 Ebdim7 | Dm7 G7 | Dm7 G7 | Cmaj7 | Bbm7 Eb7 | Bbm7 Eb7 | Bbm7 Eb7 | Abmaj7 Db7 | Cm7 Bdim7 | Bbm7 Eb7 | Bbm7 Eb7 | Cm7b5 | F7 | Bbm7 Cm7b5 | Gb7 F7 | Adim7 Bbm7 | Cm7 Dbm6 | Ab6/C Bdim7 | Bbm7 Eb7 | Ab6 | Ab6" },
  saints:{ bpm:196, name:"聖者の行進", bpb:4, slot:2, pickup:"C4 E4 F4", pickupBar:true,
    bars:["G4:4","r C4 E4 F4","G4:4","r C4 E4 F4","G4:2 E4:2","C4:2 E4:2","D4:4","r E4 E4 D4",
          "C4:3 C4","E4:2 G4:2","G4 G4 F4:2","F4:2 E4 F4","G4:2 E4:2","C4:2 D4:2","C4:4"],
    chords:"C C | C C | C C | C C | C C | C C | G7 G7 | G7 G7 | C C | C7 C7 | F F | F F | C C | C G7 | C C" },
  greensleeves:{ name:"グリーンスリーブス", bpb:3, slot:3, mode:"minor", src:"A", home:"A", pickup:"A4",
    bars:["C5:2 D5","E5:1.5 F5:0.5 E5","D5:2 B4","G4:1.5 A4:0.5 B4",
          "C5:2 A4","A4:1.5 G#4:0.5 A4","B4:2 G#4","E4:2 A4",
          "G5:3","G5:1.5 F5:0.5 E5","D5:2 B4","G4:1.5 A4:0.5 B4",
          "C5:1.5 B4:0.5 A4","G#4:1.5 F#4:0.5 G#4","A4:3~","A4:2 r"],
    chords:"Am | C | G | Em | Am | Am | E7 | E7 | C | C | G | Em | Am | E7 | Am | Am" },
  godrest:{ name:"世の人忘るな", bpb:4, slot:2, mode:"minor", src:"E", home:"E", pickup:"E4",
    bars:["E4 B4 B4 A4","G4 F#4 E4 D4","E4 F#4 G4 A4","B4:3 E4",
          "E4 B4 B4 A4","G4 F#4 E4 D4","E4 F#4 G4 A4","B4:3 B4",
          "C5 A4 B4 C5","D5 E5 B4 A4","G4 E4 F#4 G4","A4:2 G4 A4",
          "B4:2 C5 B4","B4 A4 G4 F#4","E4:2 G4:0.5 F#4:0.5 E4","A4:2 G4 A4",
          "B4 C5 D5 E5","B4 A4 G4 F#4","E4:3 r"],
    chords:"Em Em | Em D | Em Am | B B | Em Em | Em D | Em Am | B B | Am Am | Bm7 B7 | Em Em | D Em | G C | B7 B7 | Em Em | D Em | G G | B7 B7 | Em Em" }
};

// ---------- courses (入門コースとジャンル別コース): hand-picked tasks, see docs/PLAN.md sections 5 and 6 ----------
// Chords are written in the C frame, like the songs. A pick names an entry of that step's own candidate list:
// a chord ("Cmaj7"), a split cell ("Am7>D7") or a run of cells for a cliché ("C,C7"). `need` is the chord the
// harmonize steps assume in the cell. Tests check every pick against the lists and the verdicts.
// In `say` and `why`, {n:E} is a note and {c:G7} a chord written in the C frame: they are shown in the chosen key.
const BASIC_FOUNDATION = {"twinkle": [{"s": 0, "l": 4, "root": "C", "q": ""}, {"s": 4, "l": 2, "root": "F", "q": "maj7", "tech": "音を足す"}, {"s": 6, "l": 2, "root": "C", "q": ""}, {"s": 8, "l": 2, "root": "F", "q": ""}, {"s": 10, "l": 2, "root": "C", "q": "maj7", "tech": "音を足す"}, {"s": 12, "l": 2, "root": "G", "q": "7"}, {"s": 14, "l": 2, "root": "A", "q": "m7", "tech": "終止"}, {"s": 16, "l": 2, "root": "C", "q": ""}, {"s": 18, "l": 2, "root": "F", "q": "", "bass": "A", "tech": "分数"}, {"s": 20, "l": 2, "root": "C", "q": "", "bass": "G", "tech": "分数"}, {"s": 22, "l": 2, "root": "G", "q": "7", "bass": "B", "tech": "分数"}, {"s": 24, "l": 2, "root": "C", "q": ""}, {"s": 26, "l": 2, "root": "F", "q": "m6", "tech": "借用"}, {"s": 28, "l": 2, "root": "E", "q": "m7", "tech": "代理"}, {"s": 30, "l": 2, "root": "G", "q": "9", "tech": "音を足す"}, {"s": 32, "l": 4, "root": "A", "q": "m7", "tech": "代理"}, {"s": 36, "l": 1, "root": "F", "q": "", "tech": "半音"}, {"s": 37, "l": 1, "root": "F#", "q": "m7b5", "tech": "半音"}, {"s": 38, "l": 2, "root": "C", "q": "", "bass": "G", "tech": "分数"}, {"s": 40, "l": 2, "root": "F", "q": ""}, {"s": 42, "l": 1, "root": "A", "q": "m7", "tech": "向かう"}, {"s": 43, "l": 1, "root": "D", "q": "7", "tech": "向かう"}, {"s": 44, "l": 2, "root": "G", "q": "7"}, {"s": 46, "l": 2, "root": "C", "q": ""}], "saints": [{"s": 0, "l": 4, "root": "C", "q": "", "tech": "クリシェ"}, {"s": 4, "l": 4, "root": "C", "q": "maj7", "tech": "クリシェ"}, {"s": 8, "l": 4, "root": "C", "q": "6", "tech": "クリシェ"}, {"s": 12, "l": 4, "root": "C", "q": "maj7", "tech": "クリシェ"}, {"s": 16, "l": 4, "root": "E", "q": "m7", "tech": "代理"}, {"s": 20, "l": 2, "root": "A", "q": "m7", "tech": "向かう"}, {"s": 22, "l": 2, "root": "D", "q": "7", "tech": "向かう"}, {"s": 24, "l": 4, "root": "G", "q": "9", "tech": "音を足す"}, {"s": 28, "l": 4, "root": "G", "q": "7"}, {"s": 32, "l": 4, "root": "A", "q": "m7", "tech": "代理"}, {"s": 36, "l": 4, "root": "C", "q": "9", "tech": "音を足す"}, {"s": 40, "l": 4, "root": "F", "q": "m6", "tech": "借用"}, {"s": 44, "l": 2, "root": "F", "q": "", "tech": "半音"}, {"s": 46, "l": 2, "root": "F#", "q": "m7b5", "tech": "半音"}, {"s": 48, "l": 4, "root": "C", "q": "", "bass": "G", "tech": "分数"}, {"s": 52, "l": 2, "root": "C", "q": ""}, {"s": 54, "l": 1, "root": "F", "q": "m7", "tech": "終止"}, {"s": 55, "l": 1, "root": "B♭", "q": "7", "tech": "終止"}, {"s": 56, "l": 4, "root": "C", "q": ""}], "joy": [{"s": 0, "l": 4, "root": "C", "q": "maj7", "tech": "音を足す"}, {"s": 4, "l": 4, "root": "G", "q": "13", "tech": "音を足す"}, {"s": 8, "l": 4, "root": "C", "q": "", "tech": "クリシェ"}, {"s": 12, "l": 2, "root": "C", "q": "maj7", "tech": "クリシェ"}, {"s": 14, "l": 2, "root": "G", "q": ""}, {"s": 16, "l": 4, "root": "A", "q": "m7", "tech": "代理"}, {"s": 20, "l": 4, "root": "G", "q": "7", "bass": "B", "tech": "分数"}, {"s": 24, "l": 4, "root": "C", "q": "6", "tech": "音を足す"}, {"s": 28, "l": 2, "root": "B♭", "q": "7", "tech": "終止"}, {"s": 30, "l": 2, "root": "C", "q": ""}, {"s": 32, "l": 2, "root": "G", "q": "7"}, {"s": 34, "l": 2, "root": "C", "q": ""}, {"s": 36, "l": 2, "root": "B♭", "q": "7", "tech": "借用"}, {"s": 38, "l": 2, "root": "C", "q": ""}, {"s": 40, "l": 2, "root": "G", "q": "7"}, {"s": 42, "l": 1, "root": "E", "q": "m7", "tech": "向かう"}, {"s": 43, "l": 1, "root": "A", "q": "7", "tech": "向かう"}, {"s": 44, "l": 2, "root": "A♭", "q": "7", "tech": "半音"}, {"s": 46, "l": 2, "root": "G", "q": ""}, {"s": 48, "l": 4, "root": "E", "q": "m7", "tech": "代理"}, {"s": 52, "l": 4, "root": "G", "q": "7", "bass": "D", "tech": "分数"}, {"s": 56, "l": 4, "root": "C", "q": ""}, {"s": 60, "l": 2, "root": "F", "q": "m6", "tech": "終止"}, {"s": 62, "l": 2, "root": "C", "q": ""}], "amazing": [{"s": 0, "l": 3, "root": "C", "q": ""}, {"s": 3, "l": 3, "root": "C", "q": "7"}, {"s": 6, "l": 3, "root": "F", "q": "maj7", "tech": "音を足す"}, {"s": 9, "l": 3, "root": "C", "q": "", "bass": "E", "tech": "分数"}, {"s": 12, "l": 3, "root": "C", "q": ""}, {"s": 15, "l": 3, "root": "D", "q": "7", "tech": "向かう"}, {"s": 18, "l": 3, "root": "G", "q": "7sus4", "tech": "音を足す"}, {"s": 21, "l": 3, "root": "G", "q": "7"}, {"s": 24, "l": 3, "root": "A", "q": "m7", "tech": "代理"}, {"s": 27, "l": 3, "root": "C", "q": "7"}, {"s": 30, "l": 3, "root": "F", "q": "m6", "tech": "借用"}, {"s": 33, "l": 3, "root": "E", "q": "m7", "tech": "代理"}, {"s": 36, "l": 3, "root": "C", "q": ""}, {"s": 39, "l": 3, "root": "F", "q": "", "bass": "G", "tech": "分数"}, {"s": 42, "l": 3, "root": "C", "q": ""}, {"s": 45, "l": 3, "root": "C", "q": ""}], "greensleeves": [{"s": 0, "l": 3, "root": "C", "q": "m7", "tech": "音を足す"}, {"s": 3, "l": 3, "root": "E♭", "q": "maj7", "tech": "音を足す"}, {"s": 6, "l": 3, "root": "B♭", "q": ""}, {"s": 9, "l": 3, "root": "G", "q": "m"}, {"s": 12, "l": 3, "root": "E♭", "q": "maj7", "tech": "代理"}, {"s": 15, "l": 3, "root": "C", "q": "m", "bass": "E♭", "tech": "分数"}, {"s": 18, "l": 3, "root": "G", "q": "7b9", "tech": "音を足す"}, {"s": 21, "l": 3, "root": "G", "q": "7"}, {"s": 24, "l": 3, "root": "E♭", "q": ""}, {"s": 27, "l": 3, "root": "E♭", "q": ""}, {"s": 30, "l": 3, "root": "B♭", "q": ""}, {"s": 33, "l": 3, "root": "G", "q": "m"}, {"s": 36, "l": 2, "root": "C", "q": "m", "tech": "向かう"}, {"s": 38, "l": 1, "root": "D", "q": "7", "tech": "向かう"}, {"s": 39, "l": 3, "root": "G", "q": "7"}, {"s": 42, "l": 3, "root": "C", "q": "m"}, {"s": 45, "l": 3, "root": "C", "q": "m"}]};
const COURSE_FINALS = {"twinkle": {"basic": [{"s": 0, "l": 4, "root": "C", "q": ""}, {"s": 4, "l": 2, "root": "F", "q": "maj7", "tech": "音を足す"}, {"s": 6, "l": 2, "root": "C", "q": ""}, {"s": 8, "l": 2, "root": "F", "q": ""}, {"s": 10, "l": 2, "root": "C", "q": "maj7", "tech": "音を足す"}, {"s": 12, "l": 2, "root": "G", "q": "7"}, {"s": 14, "l": 2, "root": "A", "q": "m7", "tech": "終止"}, {"s": 16, "l": 2, "root": "C", "q": ""}, {"s": 18, "l": 2, "root": "F", "q": "", "bass": "A", "tech": "分数"}, {"s": 20, "l": 2, "root": "C", "q": "", "bass": "G", "tech": "分数"}, {"s": 22, "l": 2, "root": "G", "q": "7", "bass": "B", "tech": "分数"}, {"s": 24, "l": 2, "root": "C", "q": ""}, {"s": 26, "l": 2, "root": "F", "q": "m6", "tech": "借用"}, {"s": 28, "l": 2, "root": "E", "q": "m7", "tech": "代理"}, {"s": 30, "l": 2, "root": "G", "q": "9", "tech": "音を足す"}, {"s": 32, "l": 4, "root": "A", "q": "m7", "tech": "代理"}, {"s": 36, "l": 1, "root": "F", "q": "", "tech": "半音"}, {"s": 37, "l": 1, "root": "F#", "q": "m7b5", "tech": "半音"}, {"s": 38, "l": 2, "root": "C", "q": "", "bass": "G", "tech": "分数"}, {"s": 40, "l": 2, "root": "F", "q": ""}, {"s": 42, "l": 1, "root": "A", "q": "m7", "tech": "向かう"}, {"s": 43, "l": 1, "root": "D", "q": "7", "tech": "向かう"}, {"s": 44, "l": 2, "root": "G", "q": "7"}, {"s": 46, "l": 2, "root": "C", "q": ""}], "jpop": [{"s": 0, "l": 4, "root": "C", "q": "add9", "tech": "音を足す"}, {"s": 4, "l": 2, "root": "F", "q": "maj7", "tech": "音を足す"}, {"s": 6, "l": 2, "root": "C", "q": "add9", "tech": "音を足す"}, {"s": 8, "l": 2, "root": "F", "q": ""}, {"s": 10, "l": 2, "root": "C", "q": "maj7", "tech": "音を足す"}, {"s": 12, "l": 2, "root": "G", "q": "7sus4", "tech": "音を足す"}, {"s": 14, "l": 2, "root": "A", "q": "m7", "tech": "終止"}, {"s": 16, "l": 2, "root": "C", "q": ""}, {"s": 18, "l": 2, "root": "F", "q": "", "bass": "A", "tech": "分数"}, {"s": 20, "l": 2, "root": "C", "q": "", "bass": "G", "tech": "分数"}, {"s": 22, "l": 2, "root": "G", "q": "7", "bass": "B", "tech": "分数"}, {"s": 24, "l": 2, "root": "C", "q": ""}, {"s": 26, "l": 2, "root": "F", "q": "m6", "tech": "借用"}, {"s": 28, "l": 2, "root": "E", "q": "m7", "tech": "代理"}, {"s": 30, "l": 2, "root": "G", "q": "9", "tech": "音を足す"}, {"s": 32, "l": 4, "root": "A", "q": "m7", "tech": "代理"}, {"s": 36, "l": 1, "root": "F", "q": "", "tech": "半音"}, {"s": 37, "l": 1, "root": "F#", "q": "m7b5", "tech": "半音"}, {"s": 38, "l": 2, "root": "C", "q": "", "bass": "G", "tech": "分数"}, {"s": 40, "l": 2, "root": "D", "q": "m7", "tech": "代理"}, {"s": 42, "l": 1, "root": "A", "q": "m7", "tech": "向かう"}, {"s": 43, "l": 1, "root": "D", "q": "7", "tech": "向かう"}, {"s": 44, "l": 2, "root": "F", "q": "", "bass": "G", "tech": "分数"}, {"s": 46, "l": 2, "root": "C", "q": ""}], "jazz": [{"s": 0, "l": 4, "root": "C", "q": "maj9", "tech": "音を足す"}, {"s": 4, "l": 2, "root": "F#", "q": "dim7", "tech": "半音"}, {"s": 6, "l": 1, "root": "G", "q": "m7", "tech": "向かう"}, {"s": 7, "l": 1, "root": "C", "q": "7", "tech": "向かう"}, {"s": 8, "l": 2, "root": "F", "q": ""}, {"s": 10, "l": 1, "root": "A", "q": "m7", "tech": "向かう"}, {"s": 11, "l": 1, "root": "A♭", "q": "7", "tech": "半音"}, {"s": 12, "l": 2, "root": "G", "q": "7b9", "tech": "音を足す"}, {"s": 14, "l": 2, "root": "A", "q": "m7", "tech": "終止"}, {"s": 16, "l": 2, "root": "C", "q": ""}, {"s": 18, "l": 2, "root": "F", "q": "", "bass": "A", "tech": "分数"}, {"s": 20, "l": 2, "root": "C", "q": "", "bass": "G", "tech": "分数"}, {"s": 22, "l": 2, "root": "G", "q": "13", "tech": "音を足す"}, {"s": 24, "l": 2, "root": "C", "q": "maj9", "tech": "音を足す"}, {"s": 26, "l": 2, "root": "F", "q": "m6", "tech": "借用"}, {"s": 28, "l": 2, "root": "E", "q": "m7", "tech": "代理"}, {"s": 30, "l": 2, "root": "G", "q": "7#9", "tech": "音を足す"}, {"s": 32, "l": 4, "root": "A", "q": "m9", "tech": "音を足す"}, {"s": 36, "l": 1, "root": "F", "q": "", "tech": "半音"}, {"s": 37, "l": 1, "root": "F#", "q": "m7b5", "tech": "半音"}, {"s": 38, "l": 2, "root": "C", "q": "", "bass": "G", "tech": "分数"}, {"s": 40, "l": 2, "root": "F", "q": ""}, {"s": 42, "l": 1, "root": "A", "q": "m7", "tech": "向かう"}, {"s": 43, "l": 1, "root": "D", "q": "7", "tech": "向かう"}, {"s": 44, "l": 1, "root": "F", "q": "m7", "tech": "終止"}, {"s": 45, "l": 1, "root": "B♭", "q": "7", "tech": "終止"}, {"s": 46, "l": 2, "root": "C", "q": "maj9", "tech": "音を足す"}], "bossa": [{"s": 0, "l": 2, "root": "C", "q": "", "tech": "クリシェ"}, {"s": 2, "l": 2, "root": "C", "q": "maj7", "tech": "クリシェ"}, {"s": 4, "l": 2, "root": "C", "q": "6", "tech": "クリシェ"}, {"s": 6, "l": 2, "root": "C", "q": "maj7", "tech": "クリシェ"}, {"s": 8, "l": 2, "root": "F", "q": "", "bass": "C", "tech": "分数"}, {"s": 10, "l": 2, "root": "C", "q": "maj9", "tech": "音を足す"}, {"s": 12, "l": 2, "root": "F", "q": "", "bass": "G", "tech": "分数"}, {"s": 14, "l": 2, "root": "A", "q": "m7", "tech": "終止"}, {"s": 16, "l": 2, "root": "C", "q": ""}, {"s": 18, "l": 2, "root": "F", "q": "", "bass": "C", "tech": "分数"}, {"s": 20, "l": 2, "root": "C", "q": "", "tech": "分数"}, {"s": 22, "l": 2, "root": "F", "q": "", "bass": "G", "tech": "分数"}, {"s": 24, "l": 2, "root": "C", "q": ""}, {"s": 26, "l": 2, "root": "F", "q": "m6", "tech": "借用"}, {"s": 28, "l": 2, "root": "E", "q": "m7", "tech": "代理"}, {"s": 30, "l": 2, "root": "G", "q": "9", "tech": "音を足す"}, {"s": 32, "l": 2, "root": "A", "q": "m7", "tech": "代理"}, {"s": 34, "l": 2, "root": "A♭", "q": "maj7", "tech": "借用"}, {"s": 36, "l": 2, "root": "F", "q": "7", "tech": "借用"}, {"s": 38, "l": 2, "root": "C", "q": "6", "tech": "音を足す"}, {"s": 40, "l": 2, "root": "F", "q": "", "bass": "C", "tech": "分数"}, {"s": 42, "l": 2, "root": "C", "q": "maj7", "tech": "音を足す"}, {"s": 44, "l": 2, "root": "F", "q": "m6", "tech": "終止"}, {"s": 46, "l": 2, "root": "C", "q": "6", "tech": "音を足す"}], "neosoul": [{"s": 0, "l": 4, "root": "C", "q": "add9", "tech": "音を足す"}, {"s": 4, "l": 2, "root": "F", "q": "maj9", "tech": "音を足す"}, {"s": 6, "l": 2, "root": "C", "q": ""}, {"s": 8, "l": 2, "root": "B♭", "q": "7", "tech": "借用"}, {"s": 10, "l": 2, "root": "C", "q": "maj7", "tech": "音を足す"}, {"s": 12, "l": 2, "root": "G", "q": "7sus4", "tech": "音を足す"}, {"s": 14, "l": 2, "root": "A", "q": "m7", "tech": "終止"}, {"s": 16, "l": 2, "root": "E♭", "q": "maj7", "tech": "借用"}, {"s": 18, "l": 2, "root": "F", "q": "m7", "tech": "借用"}, {"s": 20, "l": 2, "root": "C", "q": "maj9", "tech": "音を足す"}, {"s": 22, "l": 2, "root": "G", "q": "7sus4", "tech": "音を足す"}, {"s": 24, "l": 2, "root": "A♭", "q": "maj7", "tech": "借用"}, {"s": 26, "l": 2, "root": "F", "q": "m6", "tech": "借用"}, {"s": 28, "l": 2, "root": "E", "q": "m7", "tech": "代理"}, {"s": 30, "l": 2, "root": "G", "q": "9", "tech": "音を足す"}, {"s": 32, "l": 4, "root": "A", "q": "m9", "tech": "音を足す"}, {"s": 36, "l": 2, "root": "F", "q": "maj9", "tech": "音を足す"}, {"s": 38, "l": 2, "root": "C", "q": "maj9", "tech": "音を足す"}, {"s": 40, "l": 2, "root": "F", "q": "maj9", "tech": "音を足す"}, {"s": 42, "l": 1, "root": "A", "q": "m7", "tech": "向かう"}, {"s": 43, "l": 1, "root": "D", "q": "7", "tech": "向かう"}, {"s": 44, "l": 2, "root": "D♭", "q": "7", "tech": "終止"}, {"s": 46, "l": 2, "root": "C", "q": "maj9", "tech": "音を足す"}], "country": [{"s": 0, "l": 4, "root": "C", "q": ""}, {"s": 4, "l": 2, "root": "F", "q": "6", "tech": "音を足す"}, {"s": 6, "l": 2, "root": "C", "q": ""}, {"s": 8, "l": 2, "root": "F", "q": ""}, {"s": 10, "l": 2, "root": "C", "q": "add9", "tech": "音を足す"}, {"s": 12, "l": 2, "root": "G", "q": "7"}, {"s": 14, "l": 2, "root": "C", "q": "", "tech": "土台調整"}, {"s": 16, "l": 2, "root": "C", "q": ""}, {"s": 18, "l": 2, "root": "F", "q": "", "bass": "C", "tech": "分数"}, {"s": 20, "l": 2, "root": "C", "q": "", "bass": "G", "tech": "分数"}, {"s": 22, "l": 2, "root": "G", "q": "7", "bass": "B", "tech": "分数"}, {"s": 24, "l": 2, "root": "C", "q": ""}, {"s": 26, "l": 2, "root": "F", "q": "", "tech": "土台調整"}, {"s": 28, "l": 2, "root": "D", "q": "7", "tech": "向かう"}, {"s": 30, "l": 2, "root": "G", "q": "9", "tech": "音を足す"}, {"s": 32, "l": 4, "root": "A", "q": "m7", "tech": "代理"}, {"s": 36, "l": 2, "root": "F", "q": "", "tech": "土台調整"}, {"s": 38, "l": 2, "root": "C", "q": "", "bass": "G", "tech": "分数"}, {"s": 40, "l": 2, "root": "F", "q": ""}, {"s": 42, "l": 1, "root": "A", "q": "m7", "tech": "向かう"}, {"s": 43, "l": 1, "root": "D", "q": "7", "tech": "向かう"}, {"s": 44, "l": 2, "root": "F", "q": "", "tech": "終止"}, {"s": 46, "l": 2, "root": "C", "q": ""}], "rock": [{"s": 0, "l": 4, "root": "C", "q": ""}, {"s": 4, "l": 2, "root": "F", "q": "", "tech": "土台調整"}, {"s": 6, "l": 2, "root": "C", "q": ""}, {"s": 8, "l": 2, "root": "B♭", "q": "", "tech": "借用"}, {"s": 10, "l": 2, "root": "C", "q": "", "tech": "土台調整"}, {"s": 12, "l": 2, "root": "G", "q": "7"}, {"s": 14, "l": 2, "root": "A", "q": "m7", "tech": "終止"}, {"s": 16, "l": 2, "root": "E♭", "q": "", "tech": "借用"}, {"s": 18, "l": 2, "root": "F", "q": "", "tech": "土台調整"}, {"s": 20, "l": 2, "root": "C", "q": "", "tech": "土台調整"}, {"s": 22, "l": 2, "root": "G", "q": "7", "tech": "土台調整"}, {"s": 24, "l": 2, "root": "A♭", "q": "", "tech": "借用"}, {"s": 26, "l": 2, "root": "B♭", "q": "", "tech": "借用"}, {"s": 28, "l": 2, "root": "C", "q": "", "tech": "土台調整"}, {"s": 30, "l": 2, "root": "D", "q": "m", "tech": "土台調整"}, {"s": 32, "l": 4, "root": "A", "q": "m7", "tech": "代理"}, {"s": 36, "l": 2, "root": "F", "q": "", "tech": "土台調整"}, {"s": 38, "l": 2, "root": "C", "q": "", "bass": "G", "tech": "分数"}, {"s": 40, "l": 2, "root": "F", "q": ""}, {"s": 42, "l": 2, "root": "C", "q": "", "tech": "土台調整"}, {"s": 44, "l": 2, "root": "B♭", "q": "", "tech": "借用"}, {"s": 46, "l": 2, "root": "C", "q": ""}]}, "joy": {"basic": [{"s": 0, "l": 4, "root": "C", "q": "maj7", "tech": "音を足す"}, {"s": 4, "l": 4, "root": "G", "q": "13", "tech": "音を足す"}, {"s": 8, "l": 4, "root": "C", "q": "", "tech": "クリシェ"}, {"s": 12, "l": 2, "root": "C", "q": "maj7", "tech": "クリシェ"}, {"s": 14, "l": 2, "root": "G", "q": ""}, {"s": 16, "l": 4, "root": "A", "q": "m7", "tech": "代理"}, {"s": 20, "l": 4, "root": "G", "q": "7", "bass": "B", "tech": "分数"}, {"s": 24, "l": 4, "root": "C", "q": "6", "tech": "音を足す"}, {"s": 28, "l": 2, "root": "B♭", "q": "7", "tech": "終止"}, {"s": 30, "l": 2, "root": "C", "q": ""}, {"s": 32, "l": 2, "root": "G", "q": "7"}, {"s": 34, "l": 2, "root": "C", "q": ""}, {"s": 36, "l": 2, "root": "B♭", "q": "7", "tech": "借用"}, {"s": 38, "l": 2, "root": "C", "q": ""}, {"s": 40, "l": 2, "root": "G", "q": "7"}, {"s": 42, "l": 1, "root": "E", "q": "m7", "tech": "向かう"}, {"s": 43, "l": 1, "root": "A", "q": "7", "tech": "向かう"}, {"s": 44, "l": 2, "root": "A♭", "q": "7", "tech": "半音"}, {"s": 46, "l": 2, "root": "G", "q": ""}, {"s": 48, "l": 4, "root": "E", "q": "m7", "tech": "代理"}, {"s": 52, "l": 4, "root": "G", "q": "7", "bass": "D", "tech": "分数"}, {"s": 56, "l": 4, "root": "C", "q": ""}, {"s": 60, "l": 2, "root": "F", "q": "m6", "tech": "終止"}, {"s": 62, "l": 2, "root": "C", "q": ""}], "jpop": [{"s": 0, "l": 4, "root": "C", "q": "add9", "tech": "音を足す"}, {"s": 4, "l": 4, "root": "G", "q": "13", "tech": "音を足す"}, {"s": 8, "l": 4, "root": "C", "q": "", "tech": "クリシェ"}, {"s": 12, "l": 2, "root": "C", "q": "maj7", "tech": "クリシェ"}, {"s": 14, "l": 2, "root": "G", "q": "7sus4", "tech": "音を足す"}, {"s": 16, "l": 4, "root": "A", "q": "m7", "tech": "代理"}, {"s": 20, "l": 4, "root": "G", "q": "7", "bass": "B", "tech": "分数"}, {"s": 24, "l": 4, "root": "C", "q": "6", "tech": "音を足す"}, {"s": 28, "l": 2, "root": "F", "q": "", "bass": "G", "tech": "分数"}, {"s": 30, "l": 2, "root": "C", "q": ""}, {"s": 32, "l": 2, "root": "G", "q": "7"}, {"s": 34, "l": 2, "root": "C", "q": ""}, {"s": 36, "l": 2, "root": "G", "q": "7", "tech": "土台調整"}, {"s": 38, "l": 2, "root": "C", "q": ""}, {"s": 40, "l": 2, "root": "G", "q": "7"}, {"s": 42, "l": 1, "root": "E", "q": "m7", "tech": "向かう"}, {"s": 43, "l": 1, "root": "A", "q": "7", "tech": "向かう"}, {"s": 44, "l": 2, "root": "D", "q": "7", "tech": "土台調整"}, {"s": 46, "l": 2, "root": "G", "q": ""}, {"s": 48, "l": 4, "root": "E", "q": "m7", "tech": "代理"}, {"s": 52, "l": 4, "root": "G", "q": "7", "bass": "D", "tech": "分数"}, {"s": 56, "l": 4, "root": "C", "q": "add9", "tech": "音を足す"}, {"s": 60, "l": 2, "root": "F", "q": "", "bass": "G", "tech": "分数"}, {"s": 62, "l": 2, "root": "C", "q": ""}], "jazz": [{"s": 0, "l": 4, "root": "C", "q": "maj9", "tech": "音を足す"}, {"s": 4, "l": 4, "root": "G", "q": "13", "tech": "音を足す"}, {"s": 8, "l": 4, "root": "C", "q": "", "tech": "クリシェ"}, {"s": 12, "l": 2, "root": "C", "q": "maj7", "tech": "クリシェ"}, {"s": 14, "l": 2, "root": "G", "q": ""}, {"s": 16, "l": 4, "root": "A", "q": "m9", "tech": "音を足す"}, {"s": 20, "l": 4, "root": "G", "q": "7", "bass": "B", "tech": "分数"}, {"s": 24, "l": 4, "root": "C", "q": "6", "tech": "音を足す"}, {"s": 28, "l": 2, "root": "B♭", "q": "7", "tech": "終止"}, {"s": 30, "l": 2, "root": "C", "q": "maj9", "tech": "音を足す"}, {"s": 32, "l": 1, "root": "D", "q": "m7", "tech": "向かう"}, {"s": 33, "l": 1, "root": "G", "q": "7", "tech": "向かう"}, {"s": 34, "l": 2, "root": "C", "q": ""}, {"s": 36, "l": 2, "root": "B♭", "q": "7", "tech": "借用"}, {"s": 38, "l": 2, "root": "C", "q": ""}, {"s": 40, "l": 2, "root": "G", "q": "7#9", "tech": "音を足す"}, {"s": 42, "l": 1, "root": "E", "q": "m7", "tech": "向かう"}, {"s": 43, "l": 1, "root": "A", "q": "7", "tech": "向かう"}, {"s": 44, "l": 2, "root": "A♭", "q": "7", "tech": "半音"}, {"s": 46, "l": 2, "root": "G", "q": ""}, {"s": 48, "l": 4, "root": "E", "q": "m7", "tech": "代理"}, {"s": 52, "l": 4, "root": "G", "q": "7", "bass": "D", "tech": "分数"}, {"s": 56, "l": 4, "root": "C", "q": ""}, {"s": 60, "l": 1, "root": "F", "q": "m7", "tech": "終止"}, {"s": 61, "l": 1, "root": "B♭", "q": "7", "tech": "終止"}, {"s": 62, "l": 2, "root": "C", "q": "maj9", "tech": "音を足す"}], "bossa": [{"s": 0, "l": 4, "root": "C", "q": "maj9", "tech": "音を足す"}, {"s": 4, "l": 4, "root": "G", "q": "13", "tech": "音を足す"}, {"s": 8, "l": 4, "root": "C", "q": "", "tech": "クリシェ"}, {"s": 12, "l": 2, "root": "C", "q": "maj7", "tech": "クリシェ"}, {"s": 14, "l": 2, "root": "G", "q": ""}, {"s": 16, "l": 4, "root": "A", "q": "m7", "tech": "代理"}, {"s": 20, "l": 4, "root": "F", "q": "", "bass": "G", "tech": "分数"}, {"s": 24, "l": 4, "root": "C", "q": "6", "tech": "音を足す"}, {"s": 28, "l": 2, "root": "F", "q": "", "bass": "G", "tech": "分数"}, {"s": 30, "l": 2, "root": "C", "q": ""}, {"s": 32, "l": 2, "root": "G", "q": "7"}, {"s": 34, "l": 2, "root": "C", "q": ""}, {"s": 36, "l": 2, "root": "B♭", "q": "7", "tech": "借用"}, {"s": 38, "l": 2, "root": "C", "q": ""}, {"s": 40, "l": 2, "root": "G", "q": "7"}, {"s": 42, "l": 1, "root": "E", "q": "m7", "tech": "向かう"}, {"s": 43, "l": 1, "root": "A", "q": "7", "tech": "向かう"}, {"s": 44, "l": 2, "root": "A♭", "q": "7", "tech": "半音"}, {"s": 46, "l": 2, "root": "G", "q": ""}, {"s": 48, "l": 4, "root": "E", "q": "m7", "tech": "代理"}, {"s": 52, "l": 4, "root": "F", "q": "", "bass": "G", "tech": "分数"}, {"s": 56, "l": 4, "root": "C", "q": "6", "tech": "音を足す"}, {"s": 60, "l": 2, "root": "F", "q": "m6", "tech": "終止"}, {"s": 62, "l": 2, "root": "C", "q": "6", "tech": "音を足す"}], "neosoul": [{"s": 0, "l": 4, "root": "C", "q": "maj9", "tech": "音を足す"}, {"s": 4, "l": 4, "root": "G", "q": "13", "tech": "音を足す"}, {"s": 8, "l": 4, "root": "C", "q": "", "tech": "クリシェ"}, {"s": 12, "l": 2, "root": "C", "q": "maj7", "tech": "クリシェ"}, {"s": 14, "l": 2, "root": "G", "q": ""}, {"s": 16, "l": 4, "root": "A", "q": "m9", "tech": "音を足す"}, {"s": 20, "l": 4, "root": "G", "q": "7sus4", "tech": "音を足す"}, {"s": 24, "l": 4, "root": "C", "q": "6", "tech": "音を足す"}, {"s": 28, "l": 2, "root": "B♭", "q": "7", "tech": "終止"}, {"s": 30, "l": 2, "root": "C", "q": ""}, {"s": 32, "l": 2, "root": "G", "q": "7"}, {"s": 34, "l": 2, "root": "C", "q": ""}, {"s": 36, "l": 2, "root": "B♭", "q": "7", "tech": "借用"}, {"s": 38, "l": 2, "root": "C", "q": ""}, {"s": 40, "l": 2, "root": "G", "q": "7"}, {"s": 42, "l": 1, "root": "E", "q": "m7", "tech": "向かう"}, {"s": 43, "l": 1, "root": "A", "q": "7", "tech": "向かう"}, {"s": 44, "l": 2, "root": "A♭", "q": "7", "tech": "半音"}, {"s": 46, "l": 2, "root": "G", "q": ""}, {"s": 48, "l": 4, "root": "E", "q": "m7", "tech": "代理"}, {"s": 52, "l": 4, "root": "G", "q": "7sus4", "tech": "音を足す"}, {"s": 56, "l": 4, "root": "A♭", "q": "maj7", "tech": "借用"}, {"s": 60, "l": 2, "root": "F", "q": "m6", "tech": "終止"}, {"s": 62, "l": 2, "root": "C", "q": "maj9", "tech": "音を足す"}]}, "jingle": {"basic": [{"s": 0, "l": 4, "root": "C", "q": "", "tech": "クリシェ"}, {"s": 4, "l": 4, "root": "C", "q": "maj7", "tech": "クリシェ"}, {"s": 8, "l": 4, "root": "C", "q": "6", "tech": "クリシェ"}, {"s": 12, "l": 4, "root": "C", "q": "maj7", "tech": "クリシェ"}, {"s": 16, "l": 4, "root": "F", "q": "6", "tech": "音を足す"}, {"s": 20, "l": 2, "root": "F", "q": "", "bass": "A", "tech": "分数"}, {"s": 22, "l": 2, "root": "A", "q": "7", "tech": "向かう"}, {"s": 24, "l": 4, "root": "D", "q": "9", "tech": "音を足す"}, {"s": 28, "l": 4, "root": "G", "q": "7sus4", "tech": "音を足す"}, {"s": 32, "l": 4, "root": "C", "q": ""}, {"s": 36, "l": 4, "root": "E", "q": "m7", "tech": "代理"}, {"s": 40, "l": 4, "root": "A", "q": "m7", "tech": "代理"}, {"s": 44, "l": 2, "root": "G", "q": "m7", "tech": "向かう"}, {"s": 46, "l": 2, "root": "C", "q": "7", "tech": "向かう"}, {"s": 48, "l": 4, "root": "F", "q": "m6", "tech": "借用"}, {"s": 52, "l": 1, "root": "F", "q": "", "tech": "半音"}, {"s": 53, "l": 1, "root": "F#", "q": "m7b5", "tech": "半音"}, {"s": 54, "l": 2, "root": "C", "q": "", "bass": "G", "tech": "分数"}, {"s": 56, "l": 4, "root": "F", "q": "m6", "tech": "終止"}, {"s": 60, "l": 4, "root": "C", "q": ""}]}, "saints": {"basic": [{"s": 0, "l": 4, "root": "C", "q": "", "tech": "クリシェ"}, {"s": 4, "l": 4, "root": "C", "q": "maj7", "tech": "クリシェ"}, {"s": 8, "l": 4, "root": "C", "q": "6", "tech": "クリシェ"}, {"s": 12, "l": 4, "root": "C", "q": "maj7", "tech": "クリシェ"}, {"s": 16, "l": 4, "root": "E", "q": "m7", "tech": "代理"}, {"s": 20, "l": 2, "root": "A", "q": "m7", "tech": "向かう"}, {"s": 22, "l": 2, "root": "D", "q": "7", "tech": "向かう"}, {"s": 24, "l": 4, "root": "G", "q": "9", "tech": "音を足す"}, {"s": 28, "l": 4, "root": "G", "q": "7"}, {"s": 32, "l": 4, "root": "A", "q": "m7", "tech": "代理"}, {"s": 36, "l": 4, "root": "C", "q": "9", "tech": "音を足す"}, {"s": 40, "l": 4, "root": "F", "q": "m6", "tech": "借用"}, {"s": 44, "l": 2, "root": "F", "q": "", "tech": "半音"}, {"s": 46, "l": 2, "root": "F#", "q": "m7b5", "tech": "半音"}, {"s": 48, "l": 4, "root": "C", "q": "", "bass": "G", "tech": "分数"}, {"s": 52, "l": 2, "root": "C", "q": ""}, {"s": 54, "l": 1, "root": "F", "q": "m7", "tech": "終止"}, {"s": 55, "l": 1, "root": "B♭", "q": "7", "tech": "終止"}, {"s": 56, "l": 4, "root": "C", "q": ""}], "jazz": [{"s": 0, "l": 4, "root": "C", "q": "maj9", "tech": "音を足す"}, {"s": 4, "l": 4, "root": "C", "q": "maj7", "tech": "クリシェ"}, {"s": 8, "l": 4, "root": "C", "q": "6", "tech": "クリシェ"}, {"s": 12, "l": 4, "root": "C", "q": "maj7", "tech": "クリシェ"}, {"s": 16, "l": 4, "root": "E", "q": "m7", "tech": "代理"}, {"s": 20, "l": 2, "root": "A", "q": "m7", "tech": "向かう"}, {"s": 22, "l": 2, "root": "A♭", "q": "7", "tech": "半音"}, {"s": 24, "l": 4, "root": "G", "q": "7#9", "tech": "音を足す"}, {"s": 28, "l": 4, "root": "G", "q": "7b9", "tech": "音を足す"}, {"s": 32, "l": 4, "root": "A", "q": "m9", "tech": "音を足す"}, {"s": 36, "l": 4, "root": "C", "q": "9", "tech": "音を足す"}, {"s": 40, "l": 4, "root": "F", "q": "m6", "tech": "借用"}, {"s": 44, "l": 2, "root": "F", "q": "", "tech": "半音"}, {"s": 46, "l": 2, "root": "F#", "q": "m7b5", "tech": "半音"}, {"s": 48, "l": 4, "root": "C", "q": "", "bass": "G", "tech": "分数"}, {"s": 52, "l": 2, "root": "C", "q": ""}, {"s": 54, "l": 1, "root": "F", "q": "m7", "tech": "終止"}, {"s": 55, "l": 1, "root": "B♭", "q": "7", "tech": "終止"}, {"s": 56, "l": 4, "root": "C", "q": "maj9", "tech": "音を足す"}], "bossa": [{"s": 0, "l": 4, "root": "C", "q": "", "tech": "クリシェ"}, {"s": 4, "l": 4, "root": "C", "q": "maj7", "tech": "クリシェ"}, {"s": 8, "l": 4, "root": "C", "q": "6", "tech": "クリシェ"}, {"s": 12, "l": 4, "root": "C", "q": "maj7", "tech": "クリシェ"}, {"s": 16, "l": 4, "root": "E", "q": "m7", "tech": "代理"}, {"s": 20, "l": 2, "root": "A", "q": "m7", "tech": "向かう"}, {"s": 22, "l": 2, "root": "D", "q": "7", "tech": "向かう"}, {"s": 24, "l": 4, "root": "G", "q": "9", "tech": "音を足す"}, {"s": 28, "l": 4, "root": "F", "q": "", "bass": "G", "tech": "分数"}, {"s": 32, "l": 4, "root": "A", "q": "m7", "tech": "代理"}, {"s": 36, "l": 4, "root": "C", "q": "9", "tech": "音を足す"}, {"s": 40, "l": 4, "root": "F", "q": "", "bass": "C", "tech": "分数"}, {"s": 44, "l": 4, "root": "F", "q": "", "tech": "土台調整"}, {"s": 48, "l": 4, "root": "C", "q": "6", "tech": "音を足す"}, {"s": 52, "l": 2, "root": "C", "q": ""}, {"s": 54, "l": 2, "root": "F", "q": "m6", "tech": "終止"}, {"s": 56, "l": 4, "root": "C", "q": "6", "tech": "音を足す"}], "country": [{"s": 0, "l": 4, "root": "C", "q": "add9", "tech": "音を足す"}, {"s": 4, "l": 4, "root": "C", "q": "", "tech": "土台調整"}, {"s": 8, "l": 4, "root": "C", "q": "", "tech": "土台調整"}, {"s": 12, "l": 4, "root": "C", "q": "", "tech": "土台調整"}, {"s": 16, "l": 4, "root": "E", "q": "m7", "tech": "代理"}, {"s": 20, "l": 2, "root": "A", "q": "m7", "tech": "向かう"}, {"s": 22, "l": 2, "root": "D", "q": "7", "tech": "向かう"}, {"s": 24, "l": 4, "root": "G", "q": "9", "tech": "音を足す"}, {"s": 28, "l": 4, "root": "G", "q": "9", "tech": "音を足す"}, {"s": 32, "l": 4, "root": "C", "q": "", "tech": "土台調整"}, {"s": 36, "l": 4, "root": "C", "q": "9", "tech": "音を足す"}, {"s": 40, "l": 4, "root": "F", "q": "6", "tech": "音を足す"}, {"s": 44, "l": 4, "root": "F", "q": "", "tech": "土台調整"}, {"s": 48, "l": 4, "root": "C", "q": "", "bass": "G", "tech": "分数"}, {"s": 52, "l": 2, "root": "C", "q": ""}, {"s": 54, "l": 2, "root": "F", "q": "", "tech": "終止"}, {"s": 56, "l": 4, "root": "C", "q": ""}], "rock": [{"s": 0, "l": 4, "root": "C", "q": "", "tech": "クリシェ"}, {"s": 4, "l": 4, "root": "C", "q": "", "tech": "土台調整"}, {"s": 8, "l": 4, "root": "C", "q": "", "tech": "土台調整"}, {"s": 12, "l": 4, "root": "C", "q": "", "tech": "土台調整"}, {"s": 16, "l": 4, "root": "C", "q": "", "tech": "土台調整"}, {"s": 20, "l": 2, "root": "A", "q": "m7", "tech": "向かう"}, {"s": 22, "l": 2, "root": "D", "q": "7", "tech": "向かう"}, {"s": 24, "l": 4, "root": "G", "q": "9", "tech": "音を足す"}, {"s": 28, "l": 4, "root": "G", "q": "7sus4", "tech": "音を足す"}, {"s": 32, "l": 4, "root": "A", "q": "m7", "tech": "代理"}, {"s": 36, "l": 4, "root": "C", "q": "9", "tech": "音を足す"}, {"s": 40, "l": 4, "root": "B♭", "q": "", "tech": "借用"}, {"s": 44, "l": 4, "root": "F", "q": "", "tech": "土台調整"}, {"s": 48, "l": 4, "root": "C", "q": "", "bass": "G", "tech": "分数"}, {"s": 52, "l": 2, "root": "C", "q": ""}, {"s": 54, "l": 2, "root": "G", "q": "7sus4", "tech": "音を足す"}, {"s": 56, "l": 4, "root": "C", "q": ""}]}, "amazing": {"basic": [{"s": 0, "l": 3, "root": "C", "q": ""}, {"s": 3, "l": 3, "root": "C", "q": "7"}, {"s": 6, "l": 3, "root": "F", "q": "maj7", "tech": "音を足す"}, {"s": 9, "l": 3, "root": "C", "q": "", "bass": "E", "tech": "分数"}, {"s": 12, "l": 3, "root": "C", "q": ""}, {"s": 15, "l": 3, "root": "D", "q": "7", "tech": "向かう"}, {"s": 18, "l": 3, "root": "G", "q": "7sus4", "tech": "音を足す"}, {"s": 21, "l": 3, "root": "G", "q": "7"}, {"s": 24, "l": 3, "root": "A", "q": "m7", "tech": "代理"}, {"s": 27, "l": 3, "root": "C", "q": "7"}, {"s": 30, "l": 3, "root": "F", "q": "m6", "tech": "借用"}, {"s": 33, "l": 3, "root": "E", "q": "m7", "tech": "代理"}, {"s": 36, "l": 3, "root": "C", "q": ""}, {"s": 39, "l": 3, "root": "F", "q": "", "bass": "G", "tech": "分数"}, {"s": 42, "l": 3, "root": "C", "q": ""}, {"s": 45, "l": 3, "root": "C", "q": ""}], "neosoul": [{"s": 0, "l": 3, "root": "C", "q": "add9", "tech": "音を足す"}, {"s": 3, "l": 3, "root": "C", "q": "7"}, {"s": 6, "l": 3, "root": "F", "q": "maj9", "tech": "音を足す"}, {"s": 9, "l": 3, "root": "C", "q": "", "bass": "E", "tech": "分数"}, {"s": 12, "l": 3, "root": "C", "q": ""}, {"s": 15, "l": 3, "root": "D", "q": "7", "tech": "向かう"}, {"s": 18, "l": 3, "root": "G", "q": "7sus4", "tech": "音を足す"}, {"s": 21, "l": 3, "root": "F", "q": "", "bass": "G", "tech": "分数"}, {"s": 24, "l": 3, "root": "A", "q": "m9", "tech": "音を足す"}, {"s": 27, "l": 3, "root": "C", "q": "7"}, {"s": 30, "l": 3, "root": "F", "q": "m6", "tech": "借用"}, {"s": 33, "l": 3, "root": "E", "q": "m7", "tech": "代理"}, {"s": 36, "l": 3, "root": "A♭", "q": "maj7", "tech": "借用"}, {"s": 39, "l": 3, "root": "D♭", "q": "7", "tech": "半音"}, {"s": 42, "l": 3, "root": "C", "q": "maj9", "tech": "音を足す"}, {"s": 45, "l": 3, "root": "C", "q": ""}], "country": [{"s": 0, "l": 3, "root": "C", "q": ""}, {"s": 3, "l": 3, "root": "C", "q": "7"}, {"s": 6, "l": 3, "root": "F", "q": "6", "tech": "音を足す"}, {"s": 9, "l": 3, "root": "C", "q": "", "bass": "E", "tech": "分数"}, {"s": 12, "l": 3, "root": "C", "q": "add9", "tech": "音を足す"}, {"s": 15, "l": 3, "root": "D", "q": "7", "tech": "向かう"}, {"s": 18, "l": 3, "root": "G", "q": "", "tech": "土台調整"}, {"s": 21, "l": 3, "root": "G", "q": "9", "tech": "音を足す"}, {"s": 24, "l": 3, "root": "C", "q": "", "tech": "土台調整"}, {"s": 27, "l": 3, "root": "C", "q": "7"}, {"s": 30, "l": 3, "root": "F", "q": "", "bass": "C", "tech": "分数"}, {"s": 33, "l": 3, "root": "C", "q": "", "tech": "土台調整"}, {"s": 36, "l": 3, "root": "C", "q": ""}, {"s": 39, "l": 3, "root": "F", "q": "", "bass": "G", "tech": "分数"}, {"s": 42, "l": 3, "root": "C", "q": ""}, {"s": 45, "l": 3, "root": "C", "q": ""}], "jpop": [{"s": 0, "l": 3, "root": "C", "q": "add9", "tech": "音を足す"}, {"s": 3, "l": 3, "root": "C", "q": "7"}, {"s": 6, "l": 3, "root": "F", "q": "maj7", "tech": "音を足す"}, {"s": 9, "l": 3, "root": "C", "q": "", "bass": "E", "tech": "分数"}, {"s": 12, "l": 3, "root": "C", "q": "add9", "tech": "音を足す"}, {"s": 15, "l": 3, "root": "D", "q": "7", "tech": "向かう"}, {"s": 18, "l": 3, "root": "G", "q": "7sus4", "tech": "音を足す"}, {"s": 21, "l": 3, "root": "G", "q": "7"}, {"s": 24, "l": 3, "root": "A", "q": "m7", "tech": "代理"}, {"s": 27, "l": 3, "root": "C", "q": "7"}, {"s": 30, "l": 3, "root": "F", "q": "m6", "tech": "借用"}, {"s": 33, "l": 3, "root": "E", "q": "m7", "tech": "代理"}, {"s": 36, "l": 3, "root": "A", "q": "m7", "tech": "代理"}, {"s": 39, "l": 3, "root": "F", "q": "", "bass": "G", "tech": "分数"}, {"s": 42, "l": 3, "root": "C", "q": ""}, {"s": 45, "l": 3, "root": "C", "q": ""}]}, "greensleeves": {"basic": [{"s": 0, "l": 3, "root": "C", "q": "m7", "tech": "音を足す"}, {"s": 3, "l": 3, "root": "E♭", "q": "maj7", "tech": "音を足す"}, {"s": 6, "l": 3, "root": "B♭", "q": ""}, {"s": 9, "l": 3, "root": "G", "q": "m"}, {"s": 12, "l": 3, "root": "E♭", "q": "maj7", "tech": "代理"}, {"s": 15, "l": 3, "root": "C", "q": "m", "bass": "E♭", "tech": "分数"}, {"s": 18, "l": 3, "root": "G", "q": "7b9", "tech": "音を足す"}, {"s": 21, "l": 3, "root": "G", "q": "7"}, {"s": 24, "l": 3, "root": "E♭", "q": ""}, {"s": 27, "l": 3, "root": "E♭", "q": ""}, {"s": 30, "l": 3, "root": "B♭", "q": ""}, {"s": 33, "l": 3, "root": "G", "q": "m"}, {"s": 36, "l": 2, "root": "C", "q": "m", "tech": "向かう"}, {"s": 38, "l": 1, "root": "D", "q": "7", "tech": "向かう"}, {"s": 39, "l": 3, "root": "G", "q": "7"}, {"s": 42, "l": 3, "root": "C", "q": "m"}, {"s": 45, "l": 3, "root": "C", "q": "m"}], "jazz": [{"s": 0, "l": 3, "root": "C", "q": "m9", "tech": "音を足す"}, {"s": 3, "l": 3, "root": "E♭", "q": "maj9", "tech": "音を足す"}, {"s": 6, "l": 3, "root": "B♭", "q": ""}, {"s": 9, "l": 2, "root": "F", "q": "m7", "tech": "向かう"}, {"s": 11, "l": 1, "root": "B♭", "q": "7", "tech": "向かう"}, {"s": 12, "l": 3, "root": "E♭", "q": "maj7", "tech": "代理"}, {"s": 15, "l": 3, "root": "C", "q": "m", "bass": "E♭", "tech": "分数"}, {"s": 18, "l": 3, "root": "G", "q": "7b9", "tech": "音を足す"}, {"s": 21, "l": 3, "root": "D♭", "q": "7", "tech": "半音"}, {"s": 24, "l": 3, "root": "E♭", "q": "maj9", "tech": "音を足す"}, {"s": 27, "l": 3, "root": "E♭", "q": ""}, {"s": 30, "l": 3, "root": "B♭", "q": ""}, {"s": 33, "l": 3, "root": "G", "q": "m"}, {"s": 36, "l": 2, "root": "C", "q": "m", "tech": "向かう"}, {"s": 38, "l": 1, "root": "D", "q": "7", "tech": "向かう"}, {"s": 39, "l": 3, "root": "D♭", "q": "7", "tech": "半音"}, {"s": 42, "l": 3, "root": "C", "q": "m6", "tech": "音を足す"}, {"s": 45, "l": 3, "root": "C", "q": "m"}], "bossa": [{"s": 0, "l": 3, "root": "C", "q": "m6", "tech": "音を足す"}, {"s": 3, "l": 3, "root": "E♭", "q": "6", "tech": "音を足す"}, {"s": 6, "l": 3, "root": "B♭", "q": "", "bass": "D", "tech": "分数"}, {"s": 9, "l": 3, "root": "G", "q": "m"}, {"s": 12, "l": 3, "root": "E♭", "q": "maj7", "tech": "代理"}, {"s": 15, "l": 3, "root": "C", "q": "m", "bass": "E♭", "tech": "分数"}, {"s": 18, "l": 3, "root": "G", "q": "7b9", "tech": "音を足す"}, {"s": 21, "l": 3, "root": "G", "q": "7"}, {"s": 24, "l": 3, "root": "E♭", "q": ""}, {"s": 27, "l": 3, "root": "E♭", "q": ""}, {"s": 30, "l": 3, "root": "B♭", "q": ""}, {"s": 33, "l": 3, "root": "G", "q": "m"}, {"s": 36, "l": 2, "root": "C", "q": "m", "tech": "向かう"}, {"s": 38, "l": 1, "root": "D", "q": "7", "tech": "向かう"}, {"s": 39, "l": 3, "root": "G", "q": "7"}, {"s": 42, "l": 3, "root": "C", "q": "m6", "tech": "音を足す"}, {"s": 45, "l": 3, "root": "C", "q": "m"}], "rock": [{"s": 0, "l": 3, "root": "C", "q": "m", "tech": "土台調整"}, {"s": 3, "l": 3, "root": "E♭", "q": "", "tech": "土台調整"}, {"s": 6, "l": 3, "root": "B♭", "q": ""}, {"s": 9, "l": 3, "root": "G", "q": "m"}, {"s": 12, "l": 3, "root": "C", "q": "m", "tech": "土台調整"}, {"s": 15, "l": 3, "root": "C", "q": "m", "tech": "土台調整"}, {"s": 18, "l": 3, "root": "G", "q": "7", "tech": "土台調整"}, {"s": 21, "l": 3, "root": "G", "q": "7sus4", "tech": "音を足す"}, {"s": 24, "l": 3, "root": "E♭", "q": ""}, {"s": 27, "l": 3, "root": "E♭", "q": ""}, {"s": 30, "l": 3, "root": "B♭", "q": ""}, {"s": 33, "l": 3, "root": "G", "q": "m"}, {"s": 36, "l": 3, "root": "F", "q": "7", "tech": "借用"}, {"s": 39, "l": 3, "root": "G", "q": "7#9", "tech": "音を足す"}, {"s": 42, "l": 3, "root": "C", "q": "m"}, {"s": 45, "l": 3, "root": "C", "q": "m"}]}};
const COURSES = {
  "twinkle": {
    "basic": {
      "label": "リハモ入門",
      "desc": "基本の手法を順番にひと通り体験し、どのジャンルにも使える美しい土台を作ります。",
      "listen": [
        "4小節目：{c:G7} のあと、{c:C} ではなく {c:Am7} に進みます（偽終止）。終わると思わせて、曲が続きます。",
        "5〜9小節目：ベースが {n:C} → {n:A} → {n:G} → {n:B} → {n:C} → {n:F} → {n:E} → {n:G} → {n:A} と、下がったり上がったりしながら、なめらかにつながります。",
        "10小節目：{c:F} → {c:F#m7b5} → {c:C/G}。ベースが {n:F} → {n:F#} → {n:G} と、半音で上がります。",
        "11小節目：{c:Am7} → {c:D7} から {c:G7} へ。次の {c:G7} を目指す II–V です。"
      ],
      "steps": [
        "read",
        "cadence",
        "seventh",
        "func",
        "bass",
        "borrow",
        "toward",
        "chrom",
        "review"
      ],
      "tasks": [
        {
          "id": "r1",
          "step": "read",
          "spots": [
            {
              "bar": 4,
              "beat": 3,
              "end": true
            },
            {
              "bar": 8,
              "beat": 3
            }
          ],
          "say": "{c:C}（I）で終わると落ち着き、{c:G7}（V7）で終わると続きを待つ感じになります。"
        },
        {
          "id": "k1",
          "step": "cadence",
          "bar": 4,
          "beat": 3,
          "say": "1つ目のフレーズの終わりを I ではなく VIm7（{c:Am7}）に逃がす「偽終止」にすると、物語が続くような切なさが生まれます。",
          "picks": [
            {
              "c": "Am7",
              "best": true
            }
          ]
        },
        {
          "id": "s1",
          "step": "seventh",
          "bar": 3,
          "beat": 3,
          "say": "三和音に7度や6度を足して響きを厚くします。メロディの {n:E} はコードの3度なので、どちらも綺麗に乗ります。",
          "picks": [
            {
              "c": "Cmaj7",
              "best": true
            },
            {
              "c": "C6"
            }
          ]
        },
        {
          "id": "s2",
          "step": "seventh",
          "bar": 2,
          "beat": 1,
          "say": "IV のコードにも7度や6度を足せます。メロディの {n:A} は3度です。",
          "picks": [
            {
              "c": "Fmaj7",
              "best": true
            },
            {
              "c": "F6"
            }
          ]
        },
        {
          "id": "s3",
          "step": "seventh",
          "bar": 8,
          "beat": 3,
          "say": "8小節後半の V7 に9度（{n:A}）を足して {c:G9} にします。メロディが {n:E} → {n:D} → {n:C} と降りるのに対し、ベースが {n:E} → {n:G} → {n:A} と反行して上がります。",
          "picks": [
            {
              "c": "G9",
              "best": true
            },
            {
              "c": "G7sus4"
            }
          ]
        },
        {
          "id": "f1",
          "step": "func",
          "bar": 9,
          "beat": 1,
          "say": "再現部の頭の I を、同じ機能（T）の VIm7 か IIIm7 に置き換えます。メロディと合うほうを選びます。",
          "picks": [
            {
              "c": "Am7",
              "best": true
            },
            {
              "c": "Em7",
              "bad": true,
              "why": "メロディの {n:C} が、{c:Em7} の {n:B} と半音でぶつかります。"
            }
          ]
        },
        {
          "id": "f2",
          "step": "func",
          "bar": 8,
          "beat": 1,
          "say": "8小節前半の I を VIm7 か IIIm7 に置き換えます。{c:Em7} は根音がメロディと重なり澄んだ響きに、{c:Am7} は根音とハモって切ない深みが出ます。",
          "picks": [
            {
              "c": "Em7",
              "best": true
            },
            {
              "c": "Am7"
            }
          ]
        },
        {
          "id": "b1",
          "step": "bass",
          "bar": 5,
          "beat": 3,
          "say": "5小節後半の {c:F} を転回形 {c:F/A} にします。メロディ（ファ）とベース（ラ）が美しくハモります。",
          "picks": [
            {
              "c": "F/A",
              "best": true
            },
            {
              "c": "F/C"
            }
          ]
        },
        {
          "id": "b2",
          "step": "bass",
          "bar": 6,
          "beat": 1,
          "say": "続いて6小節前半の {c:C} を転回形 {c:C/G} にします。前の {c:F/A} からベースが {n:A} → {n:G} と下がります。",
          "picks": [
            {
              "c": "C/G",
              "best": true
            },
            {
              "c": "C/E"
            }
          ]
        },
        {
          "id": "b3",
          "step": "bass",
          "bar": 6,
          "beat": 3,
          "say": "さらに6小節後半の {c:G7} を転回形 {c:G7/B} にすると、7小節目の {c:C} へベースが {n:G} → {n:B} → {n:C} と導音で滑らかに繋がります。",
          "picks": [
            {
              "c": "G7/B",
              "best": true
            },
            {
              "c": "G7/D"
            }
          ]
        },
        {
          "id": "b4",
          "step": "bass",
          "bar": 8,
          "beat": 3,
          "say": "8小節後半のベース。そのまま（{c:G9}）だとメロディと反行して力強く、3度のシ（{c:G9/B}）にすると次の {c:Am7} へ半音で滑らかに繋がります。好きな方を選びましょう。",
          "picks": [
            {
              "c": "G9",
              "best": true
            },
            {
              "c": "G9/B",
              "best": true
            }
          ]
        },
        {
          "id": "b5",
          "step": "bass",
          "bar": 10,
          "beat": 3,
          "say": "10小節後半の {c:C} を {c:C/G} にして、後のステップで作る半音上昇ベースの「着地点」を先に作っておきます。",
          "picks": [
            {
              "c": "C/G",
              "best": true
            },
            {
              "c": "C/E"
            }
          ]
        },
        {
          "id": "w1",
          "step": "borrow",
          "bar": 7,
          "beat": 3,
          "say": "後半の盛り上がりである7小節後半に、同主短調から {c:Fm6}（サブドミナント・マイナー）を借りてくると、{c:C} → {c:Fm6} → {c:Em7} と胸を締めつける切なさが生まれます。",
          "picks": [
            {
              "c": "Fm6",
              "best": true
            },
            {
              "c": "Fm7"
            }
          ]
        },
        {
          "id": "t1",
          "step": "toward",
          "bar": 11,
          "beat": 3,
          "say": "最後の {c:G7} を着地点とみなして、枠を2つに分け、II–V（{c:Am7}–{c:D7}）にして推進力をつけます。",
          "picks": [
            {
              "c": "Am7>D7",
              "best": true
            },
            {
              "c": "D7"
            }
          ]
        },
        {
          "id": "x1",
          "step": "chrom",
          "bar": 10,
          "beat": 1,
          "say": "{c:F} の後半を ♯IVm7(♭5)（{c:F#m7b5}）にすると、ベースが {n:F} → {n:F#} → {n:G}（{c:C/G}）と半音で上がります。",
          "picks": [
            {
              "c": "F>F#m7b5",
              "best": true
            },
            {
              "c": "F#m7b5"
            }
          ]
        },
        {
          "id": "v1",
          "step": "review"
        }
      ]
    },
    "jpop": {
      "label": "J-POP風",
      "desc": "王道J-POP風：add9の透明感、sus4の浮遊感、IIm7の切なさ、IV/V終止を加えて爽やかに仕上げます。",
      "steps": [
        "seventh",
        "func",
        "bass",
        "review"
      ],
      "tasks": [
        {
          "id": "s1",
          "step": "seventh",
          "bar": 1,
          "beat": 1,
          "say": "冒頭の I に9度を足した {c:Cadd9} にすると、J-POPらしい爽やかで透明感のあるイントロになります。",
          "picks": [
            {
              "c": "Cadd9",
              "best": true
            },
            {
              "c": "C6"
            }
          ]
        },
        {
          "id": "s2",
          "step": "seventh",
          "bar": 2,
          "beat": 3,
          "say": "1小節目（{c:Cadd9}）と2小節前半（{c:Fmaj7}）の豊かな響きに合わせ、2小節後半も {c:Cadd9} にして透明感を統一します。",
          "picks": [
            {
              "c": "Cadd9",
              "best": true
            },
            {
              "c": "Cmaj7"
            }
          ]
        },
        {
          "id": "s3",
          "step": "seventh",
          "bar": 4,
          "beat": 1,
          "say": "偽終止へ向かう {c:G7} を {c:G7sus4} にすると、4度の {n:C} が保留されてエモーショナルな浮遊感が出ます。",
          "picks": [
            {
              "c": "G7sus4",
              "best": true
            },
            {
              "c": "G7b9"
            }
          ]
        },
        {
          "id": "f1",
          "step": "func",
          "bar": 11,
          "beat": 1,
          "say": "IV（{c:F}）を同じサブドミナントの IIm7（{c:Dm7}）に替えると、後半の {c:Am7}–{c:D7} へ切なく滑らかに繋がります。",
          "picks": [
            {
              "c": "Dm7",
              "best": true
            }
          ]
        },
        {
          "id": "b1",
          "step": "bass",
          "bar": 12,
          "beat": 1,
          "say": "最後の {c:G7} を {c:F/G}（IV/V）に替えると、強い緊張を和らげたJ-POP定番の優しいサビ終わりになります。",
          "picks": [
            {
              "c": "F/G",
              "best": true
            },
            {
              "c": "G7/B"
            }
          ]
        },
        {
          "id": "v1",
          "step": "review"
        }
      ]
    },
    "jazz": {
      "label": "ジャズ風",
      "desc": "本格ジャズ風：II–V分割や裏コードでベースを滑らかに動かし、後半に向かって9th・13th・♭9・#9でテンションを高めます。",
      "steps": [
        "seventh",
        "toward",
        "chrom",
        "cadence",
        "review"
      ],
      "tasks": [
        {
          "id": "s0",
          "step": "seventh",
          "bar": 1,
          "beat": 1,
          "say": "冒頭の三和音 {c:C} に長7度＋9度を足した {c:Cmaj9} にし、1音目から洗練されたジャズの響きを作ります。",
          "picks": [
            {
              "c": "Cmaj9",
              "best": true
            },
            {
              "c": "Cmaj7"
            }
          ]
        },
        {
          "id": "t1",
          "step": "toward",
          "bar": 2,
          "beat": 3,
          "say": "次の {c:F} を着地点とみなして枠を2つに分け、ジャズの基本語法である II–V（{c:Gm7}–{c:C7}）を差し込みます。",
          "picks": [
            {
              "c": "Gm7>C7",
              "best": true
            },
            {
              "c": "C7"
            }
          ]
        },
        {
          "id": "t2",
          "step": "toward",
          "bar": 3,
          "beat": 3,
          "say": "4小節目の {c:G7} に向かう II–V（{c:Am7}–{c:D7}）を差し込み、循環進行の推進力を高めます。",
          "picks": [
            {
              "c": "Am7>D7",
              "best": true
            },
            {
              "c": "D7"
            }
          ]
        },
        {
          "id": "x1",
          "step": "chrom",
          "bar": 2,
          "beat": 1,
          "say": "2小節前半を {c:F#dim7} に替えると、先ほど作った {c:Gm7} へベースが {n:F#} → {n:G} と半音で滑り込みます。",
          "picks": [
            {
              "c": "F#dim7",
              "best": true
            },
            {
              "c": "Ab7"
            }
          ]
        },
        {
          "id": "x2",
          "step": "chrom",
          "bar": 3,
          "beat": 4,
          "say": "先ほど作った {c:D7} を裏コードの {c:Ab7} に替えると、ベースが {n:A} → {n:A♭} → {n:G} と半音で滑らかに降ります。",
          "picks": [
            {
              "c": "Ab7",
              "best": true
            }
          ]
        },
        {
          "id": "s1",
          "step": "seventh",
          "bar": 4,
          "beat": 1,
          "say": "4小節前半の {c:G7} は、次のマイナーコード（{c:Am7}）へ強く引き寄せる {c:G7(b9)} にします。",
          "picks": [
            {
              "c": "G7b9",
              "best": true
            },
            {
              "c": "G7#9"
            }
          ]
        },
        {
          "id": "s2",
          "step": "seventh",
          "bar": 6,
          "beat": 3,
          "say": "5〜6小節目はあえてシンプルに保ちつつ、折り返しの {c:G7/B} だけ明るい {c:G13} にして後半の盛り上がりへつなぎます。",
          "picks": [
            {
              "c": "G13",
              "best": true
            },
            {
              "c": "G9"
            }
          ]
        },
        {
          "id": "s3",
          "step": "seventh",
          "bar": 7,
          "beat": 1,
          "say": "7小節前半の {c:C} を {c:Cmaj9} に引き上げ、後半（7〜8小節目）のテンションを高めます。",
          "picks": [
            {
              "c": "Cmaj9",
              "best": true
            },
            {
              "c": "Cmaj7"
            }
          ]
        },
        {
          "id": "s6",
          "step": "seventh",
          "bar": 8,
          "beat": 3,
          "say": "8小節後半の {c:G9} を {c:G7(#9)}（ブルーノート）にして、4小節目の♭9とは違う色彩で再現部（{c:Am9}）へ飛び込みます。",
          "picks": [
            {
              "c": "G7#9",
              "best": true
            },
            {
              "c": "G7b9"
            }
          ]
        },
        {
          "id": "s7",
          "step": "seventh",
          "bar": 9,
          "beat": 1,
          "say": "再現部の {c:Am7} に9度（{n:B}）を足した {c:Am9} にすると、深みのあるジャズの響きになります。",
          "picks": [
            {
              "c": "Am9",
              "best": true
            }
          ],
          "need": "Am7"
        },
        {
          "id": "k1",
          "step": "cadence",
          "bar": 12,
          "beat": 1,
          "say": "曲の最後の終止を、裏コードの {c:Db7}（ベースが {n:D♭} → {n:C} と半音下行）にして粋に締めくくります。",
          "picks": [
            {
              "c": "Db7",
              "best": true
            },
            {
              "c": "Fm7>Bb7",
              "best": true
            },
            {
              "c": "Fm6"
            }
          ]
        },
        {
          "id": "s8",
          "step": "seventh",
          "bar": 12,
          "beat": 3,
          "say": "最後の着地も長7度＋9度を加えた {c:Cmaj9} にして、余韻を洗練させます。",
          "picks": [
            {
              "c": "Cmaj9",
              "best": true
            },
            {
              "c": "Cmaj7"
            },
            {
              "c": "C6"
            }
          ]
        },
        {
          "id": "v1",
          "step": "review"
        }
      ]
    },
    "bossa": {
      "label": "ボサノバ風",
      "desc": "カフェ・ボサノバ風：ペダルポイントと4段階クリシェ、後半は Am7→A♭maj7→F7→C6 の洒落た半音・ブルージーな流れでまとめます。",
      "steps": [
        "setup",
        "bass",
        "cliche",
        "borrow",
        "seventh",
        "cadence",
        "review"
      ],
      "baseMods": [
        {
          "bar": 9,
          "beat": 1,
          "split": true
        },
        {
          "bar": 9,
          "beat": 3,
          "c": {
            "root": "C",
            "q": ""
          }
        },
        {
          "bar": 10,
          "beat": 1,
          "c": {
            "root": "F",
            "q": ""
          }
        },
        {
          "bar": 10,
          "beat": 2,
          "c": {
            "root": "F",
            "q": ""
          }
        },
        {
          "bar": 11,
          "beat": 3,
          "c": {
            "root": "C",
            "q": ""
          }
        },
        {
          "bar": 11,
          "beat": 4,
          "c": {
            "root": "C",
            "q": ""
          }
        }
      ],
      "tasks": [
        {
          "id": "r1",
          "step": "setup",
          "spots": [
            {
              "bar": 9,
              "beat": 1
            },
            {
              "bar": 11,
              "beat": 3
            }
          ],
          "say": "【土台の調整】9〜11小節目にボサノバらしい流れ（{c:Am7} → {c:Abmaj7} → {c:F7} → {c:C6} → {c:F/C} → {c:Cmaj7}）を作るため、9小節目を分割し、10〜11小節目の細かい分割を整理してあります。"
        },
        {
          "id": "b0",
          "step": "bass",
          "bar": 5,
          "beat": 3,
          "say": "5小節後半の {c:F/A} を主音ペダルの {c:F/C} にして、ベースの起伏を抑えます。",
          "picks": [
            {
              "c": "F/C",
              "best": true
            },
            {
              "c": "F"
            }
          ]
        },
        {
          "id": "b0b",
          "step": "bass",
          "bar": 6,
          "beat": 1,
          "say": "続けて6小節前半の {c:C/G} も基本形の {c:C} に戻し、ベースを主音（{n:C}）に保ってボサノバらしい落ち着きを作ります。",
          "picks": [
            {
              "c": "C",
              "best": true
            }
          ]
        },
        {
          "id": "b0c",
          "step": "bass",
          "bar": 6,
          "beat": 3,
          "say": "6小節後半の {c:G7/B} を {c:F/G}（Gの上にFの和音＝IV/V）にすると、強い緊張を和らげた優しいドミナントになります。",
          "picks": [
            {
              "c": "F/G",
              "best": true
            },
            {
              "c": "G7"
            }
          ]
        },
        {
          "id": "b1",
          "step": "bass",
          "bar": 3,
          "beat": 1,
          "say": "3小節前半の {c:F} も {c:F/C} にして、1〜3小節のベースを主音（{n:C}）に保つペダルポイントを作ります。",
          "picks": [
            {
              "c": "F/C",
              "best": true
            },
            {
              "c": "F/A"
            }
          ]
        },
        {
          "id": "b2",
          "step": "bass",
          "bar": 4,
          "beat": 1,
          "say": "4小節前半の {c:G7} も {c:F/G}（IV/V）にして、柔らかな響きで揃えます。",
          "picks": [
            {
              "c": "F/G",
              "best": true
            },
            {
              "c": "G7/B"
            }
          ]
        },
        {
          "id": "b3",
          "step": "bass",
          "bar": 11,
          "beat": 1,
          "say": "11小節前半の {c:F} も {c:F/C} にして、終盤にも主音ペダルの安定感を作ります。",
          "picks": [
            {
              "c": "F/C",
              "best": true
            },
            {
              "c": "F/A"
            }
          ]
        },
        {
          "id": "c1",
          "step": "cliche",
          "bar": 1,
          "beat": 1,
          "say": "1〜2小節目の {c:C}（4枠分）に4段階クリシェ（{c:C} → {c:Cmaj7} → {c:C6} → {c:Cmaj7}）を入れると、ベースを保ったまま内声が美しく動きます。",
          "picks": [
            {
              "c": "C,Cmaj7,C6,Cmaj7",
              "best": true
            },
            {
              "c": "C,Caug,C6,Caug"
            }
          ],
          "needCliche4": true
        },
        {
          "id": "w1",
          "step": "borrow",
          "bar": 9,
          "beat": 3,
          "say": "9小節後半に借用和音 {c:Abmaj7} を入れると、{c:Am7} → {c:Abmaj7} とベースが半音下行し、メロディの {n:G} が長7度として洒落て響きます。",
          "picks": [
            {
              "c": "Abmaj7",
              "best": true
            },
            {
              "c": "Ebmaj7"
            }
          ]
        },
        {
          "id": "w2",
          "step": "borrow",
          "bar": 10,
          "beat": 1,
          "say": "10小節前半の {c:F} をブルージーな {c:F7}（IV7）にすると、{c:Abmaj7} → {c:F7} → {c:C6} とボサノバらしい色気のある進行になります。",
          "picks": [
            {
              "c": "F7",
              "best": true
            },
            {
              "c": "Fm7",
            "bad": true,
            "why": "メロディの {n:A} が、{c:Fm7} の {n:A♭} と半音でぶつかります。"
            }
          ]
        },
        {
          "id": "s1",
          "step": "seventh",
          "bar": 3,
          "beat": 3,
          "say": "3小節後半の {c:Cmaj7} に9度を足した {c:Cmaj9} にすると、透明感のある浮遊した響きになります。",
          "picks": [
            {
              "c": "Cmaj9",
              "best": true
            },
            {
              "c": "C6"
            }
          ]
        },
        {
          "id": "s2",
          "step": "seventh",
          "bar": 10,
          "beat": 3,
          "say": "10小節後半の {c:C/G} を、ボサノバの代名詞である温かい {c:C6} に替えます。",
          "picks": [
            {
              "c": "C6",
              "best": true
            },
            {
              "c": "Cmaj7"
            }
          ]
        },
        {
          "id": "s2b",
          "step": "seventh",
          "bar": 11,
          "beat": 3,
          "say": "11小節後半の {c:C} を {c:Cmaj7} にし、最後の終止へ向けて柔らかな光を残します。",
          "picks": [
            {
              "c": "Cmaj7",
              "best": true
            },
            {
              "c": "C6"
            }
          ]
        },
        {
          "id": "k1",
          "step": "cadence",
          "bar": 12,
          "beat": 1,
          "say": "曲の最後は強い V7 を避け、同主短調の {c:Fm6}（IVm6 → I）で少し切なく洒落たボサノバの余韻を作ります。",
          "picks": [
            {
              "c": "Fm6",
              "best": true
            },
            {
              "c": "F"
            }
          ]
        },
        {
          "id": "s3",
          "step": "seventh",
          "bar": 12,
          "beat": 3,
          "say": "最後の着地も温かい {c:C6} にしてボサノバらしく締めくくります。",
          "picks": [
            {
              "c": "C6",
              "best": true
            },
            {
              "c": "Cmaj9"
            }
          ]
        },
        {
          "id": "v1",
          "step": "review"
        }
      ]
    },
    "neosoul": {
      "label": "ネオソウル風",
      "desc": "ネオソウル風：maj9・m9・sus4の浮遊感と、♭VII7・♭IIImaj7・IVm7・♭VImaj7の借用和音で、最初から最後まで都会的に仕上げます。",
      "steps": [
        "setup",
        "seventh",
        "borrow",
        "cadence",
        "review"
      ],
      "baseMods": [
        {
          "bar": 6,
          "beat": 1,
          "c": {
            "root": "C",
            "q": ""
          }
        },
        {
          "bar": 6,
          "beat": 3,
          "c": {
            "root": "G",
            "q": "7"
          }
        },
        {
          "bar": 10,
          "beat": 1,
          "c": {
            "root": "F",
            "q": ""
          }
        },
        {
          "bar": 10,
          "beat": 2,
          "c": {
            "root": "F",
            "q": ""
          }
        },
        {
          "bar": 10,
          "beat": 3,
          "c": {
            "root": "C",
            "q": ""
          }
        }
      ],
      "tasks": [
        {
          "id": "r1",
          "step": "setup",
          "spots": [
            {
              "bar": 6,
              "beat": 1
            },
            {
              "bar": 10,
              "beat": 1
            }
          ],
          "say": "【土台の調整】6・10小節目のクラシック的な転回形・半音進行を基本形に戻し、9thテンションを最後まで響かせやすくしてあります。"
        },
        {
          "id": "s1",
          "step": "seventh",
          "bar": 1,
          "beat": 1,
          "say": "冒頭から9度を加えた {c:Cadd9} を使い、ネオソウル特有の浮遊感を作ります。",
          "picks": [
            {
              "c": "Cadd9",
              "best": true
            },
            {
              "c": "C6"
            }
          ]
        },
        {
          "id": "s2",
          "step": "seventh",
          "bar": 2,
          "beat": 1,
          "say": "2小節前半の {c:Fmaj7} にも9度を足して {c:Fmaj9} にすると、夢見心地の広がりが生まれます。",
          "picks": [
            {
              "c": "Fmaj9",
              "best": true
            }
          ]
        },
        {
          "id": "s3",
          "step": "seventh",
          "bar": 4,
          "beat": 1,
          "say": "4小節前半の {c:G7} を {c:G7sus4} にして、トニックへの解決感をあえて曖昧に残します。",
          "picks": [
            {
              "c": "G7sus4",
              "best": true
            },
            {
              "c": "G7b9"
            }
          ]
        },
        {
          "id": "s3b",
          "step": "seventh",
          "bar": 6,
          "beat": 1,
          "say": "6小節前半を {c:Cmaj9} にし、中盤の浮遊感を途切れさせないようにします。",
          "picks": [
            {
              "c": "Cmaj9",
              "best": true
            },
            {
              "c": "Cmaj7"
            }
          ]
        },
        {
          "id": "s3c",
          "step": "seventh",
          "bar": 6,
          "beat": 3,
          "say": "6小節後半の {c:G7} も {c:G7sus4} にすると、強いドミナント感を抑えた現代R&Bらしい滑らかさになります。",
          "picks": [
            {
              "c": "G7sus4",
              "best": true
            },
            {
              "c": "G9"
            }
          ]
        },
        {
          "id": "s4",
          "step": "seventh",
          "bar": 9,
          "beat": 1,
          "say": "再現部の {c:Am7} も9度を足した {c:Am9} にして、メロウなグルーヴを深めます。",
          "picks": [
            {
              "c": "Am9",
              "best": true
            }
          ],
          "need": "Am7"
        },
        {
          "id": "s4b",
          "step": "seventh",
          "bar": 10,
          "beat": 1,
          "say": "10小節前半の {c:F} も {c:Fmaj9} にし、終盤で急に素朴に戻らないよう9thの浮遊感を保ちます。",
          "picks": [
            {
              "c": "Fmaj9",
              "best": true
            },
            {
              "c": "Fmaj7"
            }
          ]
        },
        {
          "id": "s4c",
          "step": "seventh",
          "bar": 10,
          "beat": 3,
          "say": "10小節後半の {c:C} も {c:Cmaj9} にして、都会的な響きを途切れさせません。",
          "picks": [
            {
              "c": "Cmaj9",
              "best": true
            },
            {
              "c": "Cmaj7"
            }
          ]
        },
        {
          "id": "s4d",
          "step": "seventh",
          "bar": 11,
          "beat": 1,
          "say": "11小節前半の {c:F} も {c:Fmaj9} に揃え、エンディングまで一貫したネオソウル感を作ります。",
          "picks": [
            {
              "c": "Fmaj9",
              "best": true
            },
            {
              "c": "Fmaj7"
            }
          ]
        },
        {
          "id": "w1",
          "step": "borrow",
          "bar": 3,
          "beat": 1,
          "say": "IV の代わりに借用和音 {c:Bb7}（♭VII7）を置くと、メロディの {n:F} が5度になり、一気にR&Bらしい都会的なコード感に変わります。",
          "picks": [
            {
              "c": "Bb7",
              "best": true
            },
            {
              "c": "Fm7"
            }
          ]
        },
        {
          "id": "w2",
          "step": "borrow",
          "bar": 5,
          "beat": 1,
          "say": "5小節前半の I を借用和音 {c:Ebmaj7}（♭IIImaj7）に差し替えると、ネオソウル特有の平行移動感が出ます。",
          "picks": [
            {
              "c": "Ebmaj7",
              "best": true
            },
            {
              "c": "Abmaj7"
            }
          ]
        },
        {
          "id": "w3",
          "step": "borrow",
          "bar": 5,
          "beat": 3,
          "say": "続けて5小節後半も借用和音の {c:Fm7}（IVm7）にすると、{c:Ebmaj7} → {c:Fm7} と平行移動する現代R&Bの定番進行になります。",
          "picks": [
            {
              "c": "Fm7",
              "best": true
            },
            {
              "c": "Fm6"
            }
          ]
        },
        {
          "id": "w4",
          "step": "borrow",
          "bar": 7,
          "beat": 1,
          "say": "7小節前半の I も借用和音 {c:Abmaj7}（♭VImaj7）に大胆に差し替えると、メロディの {n:G} が長7度としてドラマチックに輝きます。",
          "picks": [
            {
              "c": "Abmaj7",
              "best": true
            },
            {
              "c": "Ebmaj7"
            }
          ]
        },
        {
          "id": "k1",
          "step": "cadence",
          "bar": 12,
          "beat": 1,
          "say": "最後の {c:G7} を裏コード（{c:Db7}）に替えると、ベースが半音で滑り込んでエンディングを迎えます。",
          "picks": [
            {
              "c": "Db7",
              "best": true
            },
            {
              "c": "Fm6"
            }
          ]
        },
        {
          "id": "s5",
          "step": "seventh",
          "bar": 12,
          "beat": 3,
          "say": "最後の着地も {c:Cmaj9} にすると、ネオソウルらしい余韻を残して終われます。",
          "picks": [
            {
              "c": "Cmaj9",
              "best": true
            },
            {
              "c": "Cmaj7"
            }
          ]
        },
        {
          "id": "v1",
          "step": "review"
        }
      ]
    },
    "harm": [
      {
        "id": "h1",
        "step": "cad",
        "bar": 4,
        "beat": 3,
        "say": "フレーズの最後の音 {n:C} は I の音です。I で終わります。",
        "picks": [
          {
            "c": "C",
            "best": true
          },
          {
            "c": "G",
            "bad": true,
            "why": "{n:C} は V のコードの音ではなく、ぶつかります。"
          }
        ]
      },
      {
        "id": "h2",
        "step": "cad",
        "bar": 8,
        "beat": 3,
        "say": "最後の音 {n:D} は V の音です。V で区切ると、まだ続く感じになります。",
        "picks": [
          {
            "c": "G",
            "best": true
          },
          {
            "c": "C"
          }
        ]
      },
      {
        "id": "h3",
        "step": "cad",
        "bar": 12,
        "beat": 3,
        "say": "曲の終わりです。最後の音 {n:C} を含む I で終わります。",
        "picks": [
          {
            "c": "C",
            "best": true
          },
          {
            "c": "G",
            "bad": true,
            "why": "{n:C} は V のコードの音ではなく、ぶつかります。"
          }
        ]
      },
      {
        "id": "h4",
        "step": "rhythm",
        "say": "メロディが2拍ずつ同じ音で進むので、2拍に1つずつコードを置きます。"
      },
      {
        "id": "h5",
        "step": "prim",
        "bar": 1,
        "beat": 1,
        "say": "骨格の音は {n:C} と {n:G} です。両方を含むコードを選びます。",
        "picks": [
          {
            "c": "C",
            "best": true
          },
          {
            "c": "G",
            "bad": true,
            "why": "{n:C} が V のコードの音とぶつかります。"
          }
        ]
      },
      {
        "id": "h6",
        "step": "prim",
        "bar": 2,
        "beat": 1,
        "say": "骨格の音は {n:A} です。{n:A} を3度としてしっかり支える IV を選びます。",
        "picks": [
          {
            "c": "F",
            "best": true
          },
          {
            "c": "C"
          }
        ]
      },
      {
        "id": "h7",
        "step": "prim",
        "bar": 3,
        "beat": 1,
        "say": "骨格の音は {n:F} です。{n:F} を含むコードを選びます。",
        "picks": [
          {
            "c": "F",
            "best": true
          },
          {
            "c": "G7"
          },
          {
            "c": "C",
            "bad": true,
            "why": "{n:F} が、I のコードの {n:E} と半音でぶつかります。"
          }
        ]
      },
      {
        "id": "h8",
        "step": "prim",
        "bar": 4,
        "beat": 1,
        "say": "骨格の音は {n:D} です。{n:D} を含むコードを選びます。",
        "picks": [
          {
            "c": "G7",
            "best": true
          },
          {
            "c": "G"
          }
        ]
      },
      {
        "id": "h9",
        "step": "prim",
        "bar": 5,
        "beat": 3,
        "say": "骨格の音は {n:F} です。前半の I（{c:C}）から動きを出します。",
        "picks": [
          {
            "c": "F",
            "best": true
          },
          {
            "c": "G7"
          },
          {
            "c": "C",
            "bad": true,
            "why": "{n:F} が、I のコードの {n:E} と半音でぶつかります。"
          }
        ]
      },
      {
        "id": "h10",
        "step": "flow"
      },
      {
        "id": "h11",
        "step": "widen",
        "bar": 9,
        "beat": 1,
        "need": "C",
        "say": "I を、同じ機能の VIm か IIIm に替えます。メロディと合うほうを選びます。",
        "picks": [
          {
            "c": "Am",
            "best": true
          },
          {
            "c": "Em",
            "bad": true,
            "why": "メロディの {n:C} が、IIIm の {n:B} と半音でぶつかります。"
          }
        ]
      },
      {
        "id": "h12",
        "step": "widen",
        "bar": 6,
        "beat": 1,
        "need": "C",
        "say": "ここも I を VIm か IIIm に替えます。メロディの {n:E} は、どちらにも含まれます。",
        "picks": [
          {
            "c": "Em",
            "best": true
          },
          {
            "c": "Am"
          }
        ]
      },
      {
        "id": "h13",
        "step": "color",
        "bar": 11,
        "beat": 3,
        "need": "C",
        "needNext": "G7",
        "say": "次の {c:G7} へ向かう {c:D7} を置くと、終止に向かって勢いが出ます。",
        "picks": [
          {
            "c": "D7",
            "best": true
          },
          {
            "c": "C6"
          }
        ]
      },
      {
        "id": "h14",
        "step": "color",
        "bar": 10,
        "beat": 1,
        "need": "F",
        "say": "IV に7度や6度を足して色を付けます。",
        "picks": [
          {
            "c": "Fmaj7",
            "best": true
          },
          {
            "c": "F6"
          },
          {
            "c": "Fm6",
            "bad": true,
            "why": "{c:Fm6} の {n:A♭} が、メロディの {n:A} と半音でぶつかります。"
          }
        ]
      }
    ],
    "country": {
      "label": "カントリー風",
      "desc": "カントリー風：maj7や偽終止を外して素朴な6th・add9にし、V7/V（ドッペルドミナント）で推進力を出す陽気なアレンジです。",
      "steps": [
        "setup",
        "seventh",
        "toward",
        "bass",
        "cadence",
        "review"
      ],
      "baseMods": [
        {
          "bar": 4,
          "beat": 3,
          "c": {
            "root": "C",
            "q": ""
          }
        },
        {
          "bar": 7,
          "beat": 3,
          "c": {
            "root": "F",
            "q": ""
          }
        },
        {
          "bar": 10,
          "beat": 1,
          "c": {
            "root": "F",
            "q": ""
          }
        },
        {
          "bar": 10,
          "beat": 2,
          "c": {
            "root": "F",
            "q": ""
          }
        }
      ],
      "tasks": [
        {
          "id": "r1",
          "step": "setup",
          "spots": [
            {
              "bar": 4,
              "beat": 3
            },
            {
              "bar": 7,
              "beat": 3
            }
          ],
          "say": "【土台の調整】カントリーの陽気さを保つため、切ない偽終止（{c:Am7}）、暗い借用和音（{c:Fm6}）、半音進行（{c:F#m7b5}）を明るい基本コードに戻してあります。"
        },
        {
          "id": "s1",
          "step": "seventh",
          "bar": 2,
          "beat": 1,
          "say": "入門で置いた長7度（{c:Fmaj7}）は少し都会的すぎるため、素朴で温かみのある {c:F6} に替えてカントリーらしさを出します。",
          "picks": [
            {
              "c": "F6",
              "best": true
            },
            {
              "c": "Fadd9"
            }
          ]
        },
        {
          "id": "s2",
          "step": "seventh",
          "bar": 3,
          "beat": 3,
          "say": "こちらも長7度（{c:Cmaj7}）を外し、開放的な {c:Cadd9} にして明るく広がる響きにします。",
          "picks": [
            {
              "c": "Cadd9",
              "best": true
            },
            {
              "c": "C6"
            }
          ]
        },
        {
          "id": "t1",
          "step": "toward",
          "bar": 8,
          "beat": 1,
          "say": "次の {c:G9} に向かう {c:D7}（ドッペルドミナント＝V7/V）を置きます。カントリー特有の力強い推進力が生まれます。",
          "picks": [
            {
              "c": "D7",
              "best": true
            }
          ]
        },
        {
          "id": "b1",
          "step": "bass",
          "bar": 5,
          "beat": 3,
          "say": "5小節後半の {c:F/A} を {c:F/C} に替えると、ベースが主音（{n:C}）を保ち、素朴で安定したカントリーの伴奏感になります。",
          "picks": [
            {
              "c": "F/C",
              "best": true
            },
            {
              "c": "F"
            }
          ]
        },
        {
          "id": "k1",
          "step": "cadence",
          "bar": 12,
          "beat": 1,
          "say": "曲の最後も V7 ではなく IV の {c:F} を置き、変格終止（アーメン終止）の大らかな響きで終わります。",
          "picks": [
            {
              "c": "F",
              "best": true
            },
            {
              "c": "Fm6"
            }
          ]
        },
        {
          "id": "v1",
          "step": "review"
        }
      ]
    },
    "rock": {
      "label": "ロック風",
      "desc": "ロック風：骨太な三和音を土台に、♭VII・♭III・♭VI の借用和音と | A♭ B♭ | C Dm |、最後は ♭VII → I で力強く決めます。",
      "steps": [
        "setup",
        "borrow",
        "review"
      ],
      "baseMods": [
        {
          "bar": 2,
          "beat": 1,
          "c": {
            "root": "F",
            "q": ""
          }
        },
        {
          "bar": 3,
          "beat": 3,
          "c": {
            "root": "C",
            "q": ""
          }
        },
        {
          "bar": 5,
          "beat": 3,
          "c": {
            "root": "F",
            "q": ""
          }
        },
        {
          "bar": 6,
          "beat": 1,
          "c": {
            "root": "C",
            "q": ""
          }
        },
        {
          "bar": 6,
          "beat": 3,
          "c": {
            "root": "G",
            "q": "7"
          }
        },
        {
          "bar": 7,
          "beat": 3,
          "c": {
            "root": "F",
            "q": ""
          }
        },
        {
          "bar": 8,
          "beat": 1,
          "c": {
            "root": "C",
            "q": ""
          }
        },
        {
          "bar": 8,
          "beat": 3,
          "c": {
            "root": "D",
            "q": "m"
          }
        },
        {
          "bar": 10,
          "beat": 1,
          "c": {
            "root": "F",
            "q": ""
          }
        },
        {
          "bar": 10,
          "beat": 2,
          "c": {
            "root": "F",
            "q": ""
          }
        },
        {
          "bar": 11,
          "beat": 3,
          "c": {
            "root": "C",
            "q": ""
          }
        },
        {
          "bar": 11,
          "beat": 4,
          "c": {
            "root": "C",
            "q": ""
          }
        }
      ],
      "tasks": [
        {
          "id": "r1",
          "step": "setup",
          "spots": [
            {
              "bar": 8,
              "beat": 1
            },
            {
              "bar": 11,
              "beat": 3
            }
          ],
          "say": "【土台の調整】ロックのストレートな力強さを活かすため、長7度やジャズ的な II–V 分割（11小節目の {c:Am7}–{c:D7}）を三和音に戻し、8小節目を {c:C} → {c:Dm} にしてあります。"
        },
        {
          "id": "w1",
          "step": "borrow",
          "bar": 3,
          "beat": 1,
          "say": "IV の代わりに同主短調から三和音の {c:Bb}（♭VII）を借ります。♭VII → I はロックを象徴する力強い進行です。",
          "picks": [
            {
              "c": "Bb",
              "best": true
            },
            {
              "c": "Bb7"
            }
          ]
        },
        {
          "id": "w2",
          "step": "borrow",
          "bar": 5,
          "beat": 1,
          "say": "I の代わりに三和音の {c:Eb}（♭III）を置くと、一気にスケールの大きなクラシック・ロックの響きになります。",
          "picks": [
            {
              "c": "Eb",
              "best": true
            },
            {
              "c": "Ebmaj7"
            }
          ]
        },
        {
          "id": "w3",
          "step": "borrow",
          "bar": 7,
          "beat": 1,
          "say": "7小節前半に三和音の {c:Ab}（♭VI）を借りてきます。",
          "picks": [
            {
              "c": "Ab",
              "best": true
            },
            {
              "c": "Abmaj7"
            }
          ]
        },
        {
          "id": "w4",
          "step": "borrow",
          "bar": 7,
          "beat": 3,
          "say": "続けて7小節後半に {c:Bb}（♭VII）を置くと、{c:Ab} → {c:Bb} → {c:C} → {c:Dm} という王道ロックの進行が完成します。",
          "picks": [
            {
              "c": "Bb",
              "best": true
            },
            {
              "c": "Bb7"
            }
          ]
        },
        {
          "id": "w5",
          "step": "borrow",
          "bar": 12,
          "beat": 1,
          "say": "曲の最後（12小節前半）も V7 ではなく三和音の {c:Bb}（♭VII）に替えると、{c:F} → {c:C} → {c:Bb} → {c:C} と堂々としたロック終止で締めくくれます。",
          "picks": [
            {
              "c": "Bb",
              "best": true
            }
          ]
        },
        {
          "id": "v1",
          "step": "review"
        }
      ]
    }
  },
  "joy": {
    "basic": {
      "label": "リハモ入門",
      "desc": "基本の手法を順番にひと通り体験します。",
      "steps": [
        "read",
        "cadence",
        "seventh",
        "cliche",
        "func",
        "bass",
        "toward",
        "chrom",
        "borrow",
        "review"
      ],
      "tasks": [
        {
          "id": "r1",
          "step": "read",
          "spots": [
            {
              "bar": 4,
              "beat": 3
            },
            {
              "bar": 8,
              "beat": 3,
              "end": true
            }
          ],
          "say": "4小節目は V で区切って続きを待ち、8小節目は I で終わります。"
        },
        {
          "id": "k1",
          "step": "cadence",
          "bar": 8,
          "beat": 1,
          "say": "2つ目のフレーズの終わり方を替えます。♭VII7 → I（バックドア）は、ジャズらしく柔らかな終わり方です。",
          "picks": [
            {
              "c": "Bb7",
              "best": true
            },
            {
              "c": "Fm6"
            },
            {
              "c": "F"
            }
          ]
        },
        {
          "id": "k2",
          "step": "cadence",
          "bar": 16,
          "beat": 1,
          "say": "曲の最後の終わり方を替えます。IVm6 → I は、温かく少し切ない余韻を残して終わります。",
          "picks": [
            {
              "c": "Fm6",
              "best": true
            },
            {
              "c": "Bb7"
            },
            {
              "c": "F"
            }
          ]
        },
        {
          "id": "s1",
          "step": "seventh",
          "bar": 1,
          "beat": 1,
          "say": "冒頭の I に長7度を足して、透明感のある響きにします。",
          "picks": [
            {
              "c": "Cmaj7",
              "best": true
            },
            {
              "c": "C6"
            }
          ]
        },
        {
          "id": "s2",
          "step": "seventh",
          "bar": 2,
          "beat": 1,
          "say": "V7 に13度（{n:E}）を足すと、3拍目のメロディ {n:E} と綺麗に響き合います。",
          "picks": [
            {
              "c": "G13",
              "best": true
            },
            {
              "c": "G9"
            }
          ]
        },
        {
          "id": "s3",
          "step": "seventh",
          "bar": 7,
          "beat": 1,
          "say": "I に6度や9度を足します。メロディに根音の {n:C} があるので、長7度（{n:B}）は避けます。",
          "picks": [
            {
              "c": "C6",
              "best": true
            },
            {
              "c": "Cadd9"
            }
          ]
        },
        {
          "id": "c1",
          "step": "cliche",
          "bar": 3,
          "beat": 1,
          "say": "I が2枠続く所で、内声を半音下げて線を作ります。",
          "picks": [
            {
              "c": "C,Cmaj7",
              "best": true
            },
            {
              "c": "C,Caug"
            }
          ]
        },
        {
          "id": "f1",
          "step": "func",
          "bar": 5,
          "beat": 1,
          "say": "2回目のテーマの入りを、I の仲間である VIm7 に替えて表情を変えます。",
          "picks": [
            {
              "c": "Am7",
              "best": true
            },
            {
              "c": "Em7"
            }
          ]
        },
        {
          "id": "f2",
          "step": "func",
          "bar": 13,
          "beat": 1,
          "say": "最後のテーマ再現は IIIm7 に替えて、軽やかで洗練された雰囲気にします。",
          "picks": [
            {
              "c": "Em7",
              "best": true
            },
            {
              "c": "Am7"
            }
          ]
        },
        {
          "id": "b1",
          "step": "bass",
          "bar": 6,
          "beat": 1,
          "say": "{c:G7} のベースを3度の {n:B} にすると、前の {c:Am7} からベースが {n:A} → {n:B} → {n:C} と階段状に上がります。",
          "picks": [
            {
              "c": "G7/B",
              "best": true
            },
            {
              "c": "G7/D"
            }
          ]
        },
        {
          "id": "b2",
          "step": "bass",
          "bar": 14,
          "beat": 1,
          "say": "{c:G7} のベースを5度の {n:D} にすると、前の {c:Em7} からベースが {n:E} → {n:D} → {n:C} と階段状に下がります。",
          "picks": [
            {
              "c": "G7/D",
              "best": true
            },
            {
              "c": "G7/B"
            }
          ]
        },
        {
          "id": "t1",
          "step": "toward",
          "bar": 11,
          "beat": 3,
          "say": "次の {c:D7} を着地点とみなして、枠を2つに分け、II–V（{c:Em7}–{c:A7}）にします。次の {c:D7} → {c:G} へ勢いよくつながります。",
          "picks": [
            {
              "c": "Em7>A7",
              "best": true
            },
            {
              "c": "A7"
            }
          ]
        },
        {
          "id": "x1",
          "step": "chrom",
          "bar": 12,
          "beat": 1,
          "say": "次の {c:G} へ半音上から降りる裏コード（{c:Ab7}）に替えます。ベースが {n:Ab} → {n:G} と半音で下がります。",
          "picks": [
            {
              "c": "Ab7",
              "best": true
            },
            {
              "c": "F#dim7"
            }
          ]
        },
        {
          "id": "w1",
          "step": "borrow",
          "bar": 10,
          "beat": 1,
          "say": "後半の {c:G7} を同主短調から借りた {c:Bb7}（♭VII7）に替えると、メロディの {n:D}（3度）と {n:E}（#11th）が浮かび上がります。",
          "picks": [
            {
              "c": "Bb7",
              "best": true
            }
          ]
        },
        {
          "id": "v1",
          "step": "review"
        }
      ]
    },
    "harm": [
      {
        "id": "h1",
        "step": "cad",
        "bar": 4,
        "beat": 3,
        "say": "最後の音 {n:D} は V の音です。V で区切ると、まだ続く感じになります。",
        "picks": [
          {
            "c": "G",
            "best": true
          },
          {
            "c": "C"
          }
        ]
      },
      {
        "id": "h2",
        "step": "cad",
        "bar": 8,
        "beat": 3,
        "say": "最後の音は主音の {n:C} なので、I で終わります。",
        "picks": [
          {
            "c": "C",
            "best": true
          },
          {
            "c": "G",
            "bad": true,
            "why": "{n:C} は V のコードの音ではなく、ぶつかります。"
          }
        ]
      },
      {
        "id": "h3",
        "step": "cad",
        "bar": 16,
        "beat": 3,
        "say": "曲の終わりです。I で終わります。",
        "picks": [
          {
            "c": "C",
            "best": true
          },
          {
            "c": "G",
            "bad": true,
            "why": "{n:C} は V のコードの音ではなく、ぶつかります。"
          }
        ]
      },
      {
        "id": "h4",
        "step": "rhythm",
        "say": "1小節に1つが基本です。フレーズの終わりと、9〜12小節目は2拍ずつにします。"
      },
      {
        "id": "h5",
        "step": "prim",
        "bar": 2,
        "beat": 1,
        "say": "骨格の音は {n:G} と {n:E}（または {n:F} と {n:D}）です。V7 で動きを出します。",
        "picks": [
          {
            "c": "G7",
            "best": true
          },
          {
            "c": "C"
          }
        ]
      },
      {
        "id": "h6",
        "step": "prim",
        "bar": 3,
        "beat": 1,
        "say": "骨格の音は {n:C} と {n:E} です。両方を含むコードを選びます。",
        "picks": [
          {
            "c": "C",
            "best": true
          },
          {
            "c": "G",
            "bad": true,
            "why": "{n:C} が V のコードの音とぶつかります。"
          }
        ]
      },
      {
        "id": "h7",
        "step": "prim",
        "bar": 9,
        "beat": 1,
        "say": "骨格の音は {n:D} です。{n:D} を含むコードを選びます。",
        "picks": [
          {
            "c": "G",
            "best": true
          },
          {
            "c": "G7"
          }
        ]
      },
      {
        "id": "h8",
        "step": "prim",
        "bar": 12,
        "beat": 3,
        "say": "後半の折り返し（半終止）です。骨格の音 {n:G} を含む V で区切ります。",
        "picks": [
          {
            "c": "G",
            "best": true
          },
          {
            "c": "C"
          }
        ]
      },
      {
        "id": "h9",
        "step": "flow"
      },
      {
        "id": "h10",
        "step": "widen",
        "bar": 5,
        "beat": 1,
        "need": "C",
        "say": "2回目のテーマの入りを、I から同じ機能の VIm に替えます。",
        "picks": [
          {
            "c": "Am",
            "best": true
          },
          {
            "c": "Em"
          }
        ]
      },
      {
        "id": "h11",
        "step": "widen",
        "bar": 9,
        "beat": 3,
        "need": "C",
        "say": "I を VIm に替えます。メロディの {n:E} と {n:C} を両方含みます。",
        "picks": [
          {
            "c": "Am",
            "best": true
          }
        ]
      },
      {
        "id": "h12",
        "step": "color",
        "bar": 4,
        "beat": 1,
        "need": "C",
        "needNext": "G",
        "say": "次の V へ向かう V7/V（{c:D7}）を置きます。",
        "picks": [
          {
            "c": "D7",
            "best": true
          },
          {
            "c": "C6"
          }
        ]
      },
      {
        "id": "h13",
        "step": "color",
        "bar": 11,
        "beat": 3,
        "need": "C",
        "needNext": "D7",
        "say": "次の {c:D7} へ向かう {c:A7} を置くと、つながりが強まります。",
        "picks": [
          {
            "c": "A7",
            "best": true
          },
          {
            "c": "C6"
          }
        ]
      }
    ],
    "jpop": {
      "label": "J-POP風",
      "desc": "王道J-POP風：add9の透明感と sus4 の浮遊感、IV/V（F/G）終止で爽やかなポップスに仕上げます。",
      "steps": [
        "setup",
        "seventh",
        "bass",
        "review"
      ],
      "baseMods": [
        {
          "bar": 8,
          "beat": 1,
          "c": {
            "root": "G",
            "q": "7"
          }
        },
        {
          "bar": 10,
          "beat": 1,
          "c": {
            "root": "G",
            "q": "7"
          }
        },
        {
          "bar": 12,
          "beat": 1,
          "c": {
            "root": "D",
            "q": "7"
          }
        },
        {
          "bar": 16,
          "beat": 1,
          "c": {
            "root": "G",
            "q": "7"
          }
        }
      ],
      "tasks": [
        {
          "id": "r1",
          "step": "setup",
          "spots": [
            {
              "bar": 8,
              "beat": 1
            },
            {
              "bar": 16,
              "beat": 1
            }
          ],
          "say": "【土台の調整】J-POPのストレートな爽やかさを活かすため、入門のジャズ寄りな裏コードやバックドア終止を基本のドミナントに戻してあります。"
        },
        {
          "id": "s1",
          "step": "seventh",
          "bar": 1,
          "beat": 1,
          "say": "冒頭の {c:Cmaj7} を {c:Cadd9} に替えると、J-POPらしい透明感のあるイントロになります。",
          "picks": [
            {
              "c": "Cadd9",
              "best": true
            },
            {
              "c": "C6"
            }
          ]
        },
        {
          "id": "s2",
          "step": "seventh",
          "bar": 4,
          "beat": 3,
          "say": "前半の折り返し（{c:G}）を {c:G7sus4} にすると、エモーショナルな浮遊感が生まれます。",
          "picks": [
            {
              "c": "G7sus4",
              "best": true
            },
            {
              "c": "G7"
            }
          ]
        },
        {
          "id": "s3",
          "step": "seventh",
          "bar": 15,
          "beat": 1,
          "say": "終盤の {c:C} も {c:Cadd9} にして、冒頭と響きを統一します。",
          "picks": [
            {
              "c": "Cadd9",
              "best": true
            },
            {
              "c": "Cmaj7"
            }
          ]
        },
        {
          "id": "b1",
          "step": "bass",
          "bar": 8,
          "beat": 1,
          "say": "8小節前半の {c:G7} を {c:F/G}（IV/V）にすると、Aメロの終わりが柔らかく現代的になります。",
          "picks": [
            {
              "c": "F/G",
              "best": true
            },
            {
              "c": "G7/B"
            }
          ]
        },
        {
          "id": "b2",
          "step": "bass",
          "bar": 16,
          "beat": 1,
          "say": "曲の最後も {c:F/G}（IV/V）にして、J-POP定番の優しいサビ終わりで締めくくります。",
          "picks": [
            {
              "c": "F/G",
              "best": true
            },
            {
              "c": "G7/B"
            }
          ]
        },
        {
          "id": "v1",
          "step": "review"
        }
      ]
    },
    "jazz": {
      "label": "ジャズ風",
      "desc": "本格ジャズ風：II–V分割・全編の9th・ブルーノート（#9）・裏コード終止で大人びた響きを作ります。",
      "steps": [
        "setup",
        "toward",
        "seventh",
        "cadence",
        "review"
      ],
      "baseMods": [
        {
          "bar": 16,
          "beat": 1,
          "c": {
            "root": "G",
            "q": "7"
          }
        }
      ],
      "tasks": [
        {
          "id": "r1",
          "step": "setup",
          "spots": [
            {
              "bar": 16,
              "beat": 1
            }
          ],
          "say": "【土台の調整】最後にジャズ定番の裏コード終止（{c:Db7} → {c:Cmaj9}）を入れるため、16小節前半を {c:G7} に戻してあります。"
        },
        {
          "id": "t1",
          "step": "toward",
          "bar": 9,
          "beat": 1,
          "say": "Bメロ頭の {c:G7} を II–V（{c:Dm7}–{c:G7}）に分割すると、ジャズらしい推進力が生まれます。",
          "picks": [
            {
              "c": "Dm7>G7",
              "best": true
            }
          ]
        },
        {
          "id": "s1",
          "step": "seventh",
          "bar": 1,
          "beat": 1,
          "say": "冒頭の {c:Cmaj7} に9度を足した {c:Cmaj9} にし、広がりのあるジャズの響きにします。",
          "picks": [
            {
              "c": "Cmaj9",
              "best": true
            }
          ]
        },
        {
          "id": "s2",
          "step": "seventh",
          "bar": 5,
          "beat": 1,
          "say": "5小節目の {c:Am7} も9度を足した {c:Am9} にして深みを出します。",
          "picks": [
            {
              "c": "Am9",
              "best": true
            }
          ]
        },
        {
          "id": "s3",
          "step": "seventh",
          "bar": 8,
          "beat": 3,
          "say": "A'の着地も {c:Cmaj9} にして洗練させます。",
          "picks": [
            {
              "c": "Cmaj9",
              "best": true
            },
            {
              "c": "Cmaj7"
            }
          ]
        },
        {
          "id": "s4",
          "step": "seventh",
          "bar": 11,
          "beat": 1,
          "say": "11小節前半の {c:G7} に #9度（異名同音の {n:B♭}）を足した {c:G7(#9)} でブルージーなスパイスを加えます。",
          "picks": [
            {
              "c": "G7#9",
              "best": true
            },
            {
              "c": "G7b9"
            }
          ]
        },
        {
          "id": "k1",
          "step": "cadence",
          "bar": 16,
          "beat": 1,
          "say": "曲の最後を裏コードの {c:Db7} にすると、ベースが {n:D♭} → {n:C} と半音で降りて粋に終わります。",
          "picks": [
            {
              "c": "Db7",
              "best": true
            },
            {
              "c": "Fm7>Bb7",
              "best": true
            }
          ]
        },
        {
          "id": "s5",
          "step": "seventh",
          "bar": 16,
          "beat": 3,
          "say": "最後の着地も {c:Cmaj9} にして余韻を洗練させます。",
          "picks": [
            {
              "c": "Cmaj9",
              "best": true
            },
            {
              "c": "C6"
            }
          ]
        },
        {
          "id": "v1",
          "step": "review"
        }
      ]
    },
    "bossa": {
      "label": "ボサノバ風",
      "desc": "カフェ・ボサノバ風：ベースの起伏を抑えた IV/V と、温かい 6th・maj9・Fm6→C6 終止で穏やかに仕上げます。",
      "steps": [
        "setup",
        "bass",
        "seventh",
        "review"
      ],
      "baseMods": [
        {
          "bar": 6,
          "beat": 1,
          "c": {
            "root": "G",
            "q": "7"
          }
        },
        {
          "bar": 8,
          "beat": 1,
          "c": {
            "root": "G",
            "q": "7"
          }
        },
        {
          "bar": 14,
          "beat": 1,
          "c": {
            "root": "G",
            "q": "7"
          }
        }
      ],
      "tasks": [
        {
          "id": "r1",
          "step": "setup",
          "spots": [
            {
              "bar": 6,
              "beat": 1
            },
            {
              "bar": 14,
              "beat": 1
            }
          ],
          "say": "【土台の調整】ボサノバの穏やかなベースラインを作るため、6・14小節の転回形と8小節のバックドアをいったん {c:G7} に戻してあります。"
        },
        {
          "id": "b1",
          "step": "bass",
          "bar": 6,
          "beat": 1,
          "say": "6小節目の {c:G7} を {c:F/G}（IV/V）にすると、強い緊張が和らいだカフェ風の響きになります。",
          "picks": [
            {
              "c": "F/G",
              "best": true
            },
            {
              "c": "G7/B"
            }
          ]
        },
        {
          "id": "b2",
          "step": "bass",
          "bar": 8,
          "beat": 1,
          "say": "8小節前半も {c:F/G} にして、A'の終わりを穏やかにまとめます。",
          "picks": [
            {
              "c": "F/G",
              "best": true
            }
          ]
        },
        {
          "id": "b3",
          "step": "bass",
          "bar": 14,
          "beat": 1,
          "say": "14小節目も {c:F/G} に揃えて、全体の統一感を出します。",
          "picks": [
            {
              "c": "F/G",
              "best": true
            }
          ]
        },
        {
          "id": "s1",
          "step": "seventh",
          "bar": 1,
          "beat": 1,
          "say": "冒頭の {c:Cmaj7} に9度を足した {c:Cmaj9} にして、柔らかな浮遊感を出します。",
          "picks": [
            {
              "c": "Cmaj9",
              "best": true
            },
            {
              "c": "C6"
            }
          ]
        },
        {
          "id": "s2",
          "step": "seventh",
          "bar": 15,
          "beat": 1,
          "say": "15小節目の {c:C} をボサノバの代名詞である温かい {c:C6} に替えます。",
          "picks": [
            {
              "c": "C6",
              "best": true
            },
            {
              "c": "Cmaj7"
            }
          ]
        },
        {
          "id": "s3",
          "step": "seventh",
          "bar": 16,
          "beat": 3,
          "say": "入門の {c:Fm6} 終止から着地する最後の {c:C} も {c:C6} にして、洒落た余韻で終わります。",
          "picks": [
            {
              "c": "C6",
              "best": true
            },
            {
              "c": "Cmaj9"
            }
          ]
        },
        {
          "id": "v1",
          "step": "review"
        }
      ]
    },
    "neosoul": {
      "label": "ネオソウル風",
      "desc": "ネオソウル風：maj9・m9・sus4の浮遊感と、♭IIImaj7 などの借用和音で都会的なR&Bサウンドを作ります。",
      "steps": [
        "setup",
        "seventh",
        "borrow",
        "review"
      ],
      "baseMods": [
        {
          "bar": 6,
          "beat": 1,
          "c": {
            "root": "G",
            "q": "7"
          }
        },
        {
          "bar": 14,
          "beat": 1,
          "c": {
            "root": "G",
            "q": "7"
          }
        }
      ],
      "tasks": [
        {
          "id": "r1",
          "step": "setup",
          "spots": [
            {
              "bar": 6,
              "beat": 1
            },
            {
              "bar": 14,
              "beat": 1
            }
          ],
          "say": "【土台の調整】クラシック的な転回形（{c:G7/B}・{c:G7/D}）は都会的な響きから浮くため、基本形の {c:G7} に戻してあります。"
        },
        {
          "id": "s1",
          "step": "seventh",
          "bar": 1,
          "beat": 1,
          "say": "冒頭を {c:Cmaj9} にして、ネオソウル特有のメロウな広がりを作ります。",
          "picks": [
            {
              "c": "Cmaj9",
              "best": true
            }
          ]
        },
        {
          "id": "s2",
          "step": "seventh",
          "bar": 5,
          "beat": 1,
          "say": "5小節目の {c:Am7} も9度を足した {c:Am9} にして、都会的な浮遊感を深めます。",
          "picks": [
            {
              "c": "Am9",
              "best": true
            }
          ]
        },
        {
          "id": "s3",
          "step": "seventh",
          "bar": 6,
          "beat": 1,
          "say": "6小節目の {c:G7} を {c:G7sus4} にすると、解決感をあえて曖昧に残す現代R&Bの響きになります。",
          "picks": [
            {
              "c": "G7sus4",
              "best": true
            },
            {
              "c": "G9"
            }
          ]
        },
        {
          "id": "s4",
          "step": "seventh",
          "bar": 14,
          "beat": 1,
          "say": "14小節目も {c:G7sus4} に揃えて、終盤のメロウな流れを作ります。",
          "picks": [
            {
              "c": "G7sus4",
              "best": true
            },
            {
              "c": "G9"
            }
          ]
        },
        {
          "id": "w1",
          "step": "borrow",
          "bar": 15,
          "beat": 1,
          "say": "15小節目の {c:C} を借用和音 {c:Abmaj7}（♭VImaj7）に差し替えると、メロディの {n:C} が3度になりドラマチックに響きます。",
          "picks": [
            {
              "c": "Abmaj7",
              "best": true
            },
            {
              "c": "Ebmaj7"
            }
          ]
        },
        {
          "id": "s5",
          "step": "seventh",
          "bar": 16,
          "beat": 3,
          "say": "最後の着地も {c:Cmaj9} にして、余韻を残して終わります。",
          "picks": [
            {
              "c": "Cmaj9",
              "best": true
            },
            {
              "c": "Cmaj7"
            }
          ]
        },
        {
          "id": "v1",
          "step": "review"
        }
      ]
    }
  },
  "jingle": {
    "basic": {
      "label": "リハモ入門",
      "desc": "基本の手法を順番にひと通り体験します。",
      "steps": [
        "read",
        "cadence",
        "seventh",
        "cliche",
        "func",
        "bass",
        "toward",
        "chrom",
        "borrow",
        "review"
      ],
      "tasks": [
        {
          "id": "r1",
          "step": "read",
          "spots": [
            {
              "bar": 4,
              "beat": 1,
              "end": true
            },
            {
              "bar": 8,
              "beat": 1
            }
          ],
          "say": "4小節目は I で落ち着き、8小節目は V7 で続きを待ちます。"
        },
        {
          "id": "k1",
          "step": "cadence",
          "bar": 15,
          "beat": 1,
          "say": "まず曲の最後の終わり方（V7 → I）を替えます。IVm6 → I は、少し切なくおしゃれな終わり方です。",
          "picks": [
            {
              "c": "Fm6",
              "best": true
            },
            {
              "c": "Bb7"
            },
            {
              "c": "Db7"
            }
          ]
        },
        {
          "id": "s1",
          "step": "seventh",
          "bar": 8,
          "beat": 1,
          "say": "折り返しの {c:G7} を sus4 にすると、4度の {n:C} が響いて爽やかな浮遊感が生まれます。",
          "picks": [
            {
              "c": "G7sus4",
              "best": true
            },
            {
              "c": "G9"
            },
            {
              "c": "G13"
            }
          ]
        },
        {
          "id": "s2",
          "step": "seventh",
          "bar": 5,
          "beat": 1,
          "say": "メロディが根音の {n:F} なので、長7度（{n:E}）より、6度や9度を足します。",
          "picks": [
            {
              "c": "F6",
              "best": true
            },
            {
              "c": "Fadd9"
            }
          ]
        },
        {
          "id": "s3",
          "step": "seventh",
          "bar": 7,
          "beat": 1,
          "say": "{c:D7} に9度（{n:E}）を足すと、メロディの {n:E} がコードの音になります。",
          "picks": [
            {
              "c": "D9",
              "best": true
            },
            {
              "c": "D13"
            },
            {
              "c": "D7(b9)",
              "bad": true,
              "why": "♭9 の {n:E♭} が、メロディの {n:E} と半音でぶつかります。"
            }
          ]
        },
        {
          "id": "c1",
          "step": "cliche",
          "bar": 1,
          "beat": 1,
          "say": "{c:C} が4小節続く所です。中の1音（根音）を半音ずつ下げて戻すと、止まっていた響きに線ができます。",
          "picks": [
            {
              "c": "C,Cmaj7,C6,Cmaj7",
              "best": true
            },
            {
              "c": "C,Caug,C6,Caug"
            }
          ]
        },
        {
          "id": "f1",
          "step": "func",
          "bar": 10,
          "beat": 1,
          "say": "後半の I を、同じ機能（T）の IIIm7 か VIm7 に置き換えます。",
          "picks": [
            {
              "c": "Em7",
              "best": true
            },
            {
              "c": "Am7"
            }
          ]
        },
        {
          "id": "f2",
          "step": "func",
          "bar": 11,
          "beat": 1,
          "say": "続けて I を VIm7 か IIIm7 に置き換えます。メロディと合うほうを選びます。",
          "picks": [
            {
              "c": "Am7",
              "best": true
            },
            {
              "c": "Em7",
              "bad": true,
              "why": "メロディの {n:C} が、{c:Em7} の {n:B} と半音でぶつかります。"
            }
          ]
        },
        {
          "id": "b1",
          "step": "bass",
          "bar": 6,
          "beat": 1,
          "say": "{c:F} のベースを3度の {n:A} にすると、ベースが {n:F} → {n:A} → {n:C} と上がっていきます。",
          "picks": [
            {
              "c": "F/A",
              "best": true
            },
            {
              "c": "F/C"
            }
          ]
        },
        {
          "id": "b2",
          "step": "bass",
          "bar": 14,
          "beat": 3,
          "say": "{c:C} のベースを5度の {n:G} にしておくと、次のステップで作る半音上昇ベース（{n:F} → {n:F#} → {n:G}）の着地点になります。",
          "picks": [
            {
              "c": "C/G",
              "best": true
            },
            {
              "c": "C/E"
            }
          ]
        },
        {
          "id": "t1",
          "step": "toward",
          "bar": 6,
          "beat": 3,
          "say": "次の {c:D9} を着地点とみなして、その V7（{c:A7}）を置きます。",
          "picks": [
            {
              "c": "A7",
              "best": true
            },
            {
              "c": "Em7>A7"
            }
          ]
        },
        {
          "id": "t2",
          "step": "toward",
          "bar": 12,
          "beat": 1,
          "say": "次の {c:F} を着地点とみなして、枠を2つに分け、II–V（{c:Gm7}–{c:C7}）にします。",
          "picks": [
            {
              "c": "Gm7>C7",
              "best": true
            },
            {
              "c": "C7"
            }
          ]
        },
        {
          "id": "x1",
          "step": "chrom",
          "bar": 14,
          "beat": 1,
          "say": "{c:F} の後半を ♯IVm7(♭5)（{c:F#m7b5}）にすると、ベースが {n:F} → {n:F#} → {n:G}（{c:C/G}）と半音で上がります。",
          "picks": [
            {
              "c": "F>F#m7b5",
              "best": true
            },
            {
              "c": "F#m7b5",
              "bad": true,
              "why": "枠ごと替えると、前半のメロディの {n:F} が {n:F#} と半音でぶつかります。"
            }
          ]
        },
        {
          "id": "w1",
          "step": "borrow",
          "bar": 13,
          "beat": 1,
          "say": "{c:Gm7}–{c:C7} から着地した {c:F} を、同主短調から借りた {c:Fm6} に変えると、クライマックスに深い陰りが生まれます。",
          "picks": [
            {
              "c": "Fm6",
              "best": true
            },
            {
              "c": "Fm7"
            }
          ]
        },
        {
          "id": "v1",
          "step": "review"
        }
      ]
    },
    "harm": [
      {
        "id": "h1",
        "step": "cad",
        "bar": 4,
        "beat": 1,
        "say": "最後の音 {n:E} は I に含まれるので、I で落ち着きます。",
        "picks": [
          {
            "c": "C",
            "best": true
          },
          {
            "c": "G"
          }
        ]
      },
      {
        "id": "h2",
        "step": "cad",
        "bar": 16,
        "beat": 1,
        "say": "曲の終わりです。最後の音 {n:C} を含む I で終わります。",
        "picks": [
          {
            "c": "C",
            "best": true
          },
          {
            "c": "G",
            "bad": true,
            "why": "{n:C} は V のコードの音ではなく、ぶつかります。"
          }
        ]
      },
      {
        "id": "h3",
        "step": "rhythm",
        "say": "1小節に1つが基本です。6小節目と14小節目だけ、2拍ずつにします。"
      },
      {
        "id": "h4",
        "step": "prim",
        "bar": 3,
        "beat": 1,
        "say": "骨格の音は {n:E} と {n:C} です。両方を含むコードを選びます。",
        "picks": [
          {
            "c": "C",
            "best": true
          },
          {
            "c": "G",
            "bad": true,
            "why": "{n:C} が V のコードの音とぶつかります。"
          }
        ]
      },
      {
        "id": "h5",
        "step": "prim",
        "bar": 5,
        "beat": 1,
        "say": "骨格の音は {n:F} です。{n:F} を含むコードを選びます。",
        "picks": [
          {
            "c": "F",
            "best": true
          },
          {
            "c": "G7"
          },
          {
            "c": "C",
            "bad": true,
            "why": "{n:F} が、I のコードの {n:E} と半音でぶつかります。"
          }
        ]
      },
      {
        "id": "h6",
        "step": "prim",
        "bar": 6,
        "beat": 3,
        "say": "骨格の音は {n:E} です。IV から I へ戻って落ち着かせます。",
        "picks": [
          {
            "c": "C",
            "best": true
          },
          {
            "c": "F"
          }
        ]
      },
      {
        "id": "h7",
        "step": "prim",
        "bar": 8,
        "beat": 1,
        "say": "前半の折り返し（半終止）です。骨格の音 {n:D} と {n:G} を含む V7 で区切ります。",
        "picks": [
          {
            "c": "G7",
            "best": true
          },
          {
            "c": "C"
          }
        ]
      },
      {
        "id": "h8",
        "step": "prim",
        "bar": 15,
        "beat": 1,
        "say": "骨格の音は {n:G} と {n:F} です。両方を含むコードを選びます。",
        "picks": [
          {
            "c": "G7",
            "best": true
          },
          {
            "c": "C",
            "bad": true,
            "why": "{n:F} が、I のコードの {n:E} と半音でぶつかります。"
          }
        ]
      },
      {
        "id": "h9",
        "step": "flow"
      },
      {
        "id": "h10",
        "step": "widen",
        "bar": 11,
        "beat": 1,
        "need": "C",
        "say": "I を、同じ機能の VIm か IIIm に替えます。メロディと合うほうを選びます。",
        "picks": [
          {
            "c": "Am",
            "best": true
          },
          {
            "c": "Em",
            "bad": true,
            "why": "メロディの {n:C} が、IIIm の {n:B} と半音でぶつかります。"
          }
        ]
      },
      {
        "id": "h11",
        "step": "widen",
        "bar": 10,
        "beat": 1,
        "need": "C",
        "say": "ここも I を VIm か IIIm に替えます。メロディの {n:E} は、どちらにも含まれます。",
        "picks": [
          {
            "c": "Em",
            "best": true
          },
          {
            "c": "Am"
          }
        ]
      },
      {
        "id": "h12",
        "step": "widen",
        "bar": 13,
        "beat": 1,
        "need": "F",
        "say": "IV を、同じ機能（S）の IIm に替えます。",
        "picks": [
          {
            "c": "Dm",
            "best": true
          }
        ]
      },
      {
        "id": "h13",
        "step": "color",
        "bar": 6,
        "beat": 3,
        "need": "C",
        "needNext": "D7",
        "say": "次の {c:D7} へ向かう {c:A7} を置くと、流れに勢いが出ます。",
        "picks": [
          {
            "c": "A7",
            "best": true
          },
          {
            "c": "C6"
          }
        ]
      },
      {
        "id": "h14",
        "step": "color",
        "bar": 5,
        "beat": 1,
        "need": "F",
        "say": "IV に6度や7度を足して色を付けます。",
        "picks": [
          {
            "c": "F6",
            "best": true
          },
          {
            "c": "Fmaj7"
          },
          {
            "c": "C7",
            "bad": true,
            "why": "メロディの {n:F} が、{c:C7} の {n:E} と半音でぶつかります。"
          }
        ]
      }
    ]
  },
  "saints": {
    "basic": {
      "label": "リハモ入門",
      "desc": "基本の手法を順番にひと通り体験します。",
      "steps": [
        "read",
        "cadence",
        "seventh",
        "cliche",
        "func",
        "bass",
        "toward",
        "chrom",
        "borrow",
        "review"
      ],
      "tasks": [
        {
          "id": "r1",
          "step": "read",
          "spots": [
            {
              "bar": 8,
              "beat": 1
            },
            {
              "bar": 15,
              "beat": 1,
              "end": true
            }
          ],
          "say": "8小節目は V7 で続きを待ち、15小節目は I で終わります。"
        },
        {
          "id": "k1",
          "step": "cadence",
          "bar": 14,
          "beat": 3,
          "say": "まず曲の最後の終わり方（V7 → I）を替えます。IVm7 – ♭VII7（バックドア）は、ジャズらしく柔らかな終わり方です。",
          "picks": [
            {
              "c": "Fm7>Bb7",
              "best": true
            },
            {
              "c": "Fm6"
            },
            {
              "c": "Db7"
            }
          ]
        },
        {
          "id": "s1",
          "step": "seventh",
          "bar": 10,
          "beat": 1,
          "say": "{c:C7} に9度や13度を足します。メロディの {n:E} は3度です。",
          "picks": [
            {
              "c": "C9",
              "best": true
            },
            {
              "c": "C13"
            },
            {
              "c": "C7sus4",
              "bad": true,
              "why": "sus4 は3度を4度（{n:F}）に替えるので、メロディの {n:E} とぶつかります。"
            }
          ]
        },
        {
          "id": "s2",
          "step": "seventh",
          "bar": 7,
          "beat": 1,
          "say": "V7 に9度や13度を足します。メロディの {n:D} は5度です。",
          "picks": [
            {
              "c": "G9",
              "best": true
            },
            {
              "c": "G13"
            }
          ]
        },
        {
          "id": "c1",
          "step": "cliche",
          "bar": 1,
          "beat": 1,
          "say": "冒頭で {c:C} が4小節続く所です。内声を半音ずつ動かすと、長い伸ばしの裏に美しい線ができます。",
          "picks": [
            {
              "c": "C,Cmaj7,C6,Cmaj7",
              "best": true
            },
            {
              "c": "C,Caug,C6,Caug"
            }
          ]
        },
        {
          "id": "f1",
          "step": "func",
          "bar": 5,
          "beat": 1,
          "say": "I を、同じ機能（T）の IIIm7 か VIm7 に置き換えます。メロディの {n:G} と {n:E} を両方含むほうを選びます。",
          "picks": [
            {
              "c": "Em7",
              "best": true
            },
            {
              "c": "Am7"
            }
          ]
        },
        {
          "id": "f2",
          "step": "func",
          "bar": 9,
          "beat": 1,
          "say": "ここも I を VIm7 か IIIm7 に置き換えます。メロディと合うほうを選びます。",
          "picks": [
            {
              "c": "Am7",
              "best": true
            },
            {
              "c": "Em7",
              "bad": true,
              "why": "メロディの {n:C} が、{c:Em7} の {n:B} と半音でぶつかります。"
            }
          ]
        },
        {
          "id": "b1",
          "step": "bass",
          "bar": 13,
          "beat": 1,
          "say": "{c:C} のベースを5度の {n:G} にすると、前の {c:F} からステップ8で作る半音上昇ベース（{n:F} → {n:F#} → {n:G}）の着地点になります。",
          "picks": [
            {
              "c": "C/G",
              "best": true
            },
            {
              "c": "C/E"
            }
          ]
        },
        {
          "id": "t1",
          "step": "toward",
          "bar": 6,
          "beat": 1,
          "say": "次の {c:G9} を着地点とみなして、枠を2つに分け、II–V（{c:Am7}–{c:D7}）にします。5小節目の {c:Em7} から王道の循環進行になります。",
          "picks": [
            {
              "c": "Am7>D7",
              "best": true
            },
            {
              "c": "D7"
            }
          ]
        },
        {
          "id": "x1",
          "step": "chrom",
          "bar": 12,
          "beat": 1,
          "say": "{c:F} の後半を ♯IVm7(♭5)（{c:F#m7b5}）にすると、ベースが {n:F} → {n:F#} → {n:G}（{c:C/G}）と半音で上がります。",
          "picks": [
            {
              "c": "F>F#m7b5",
              "best": true
            },
            {
              "c": "F#m7b5",
              "bad": true,
              "why": "枠ごと替えると、前半のメロディの {n:F} が {n:F#} と半音でぶつかります。"
            }
          ]
        },
        {
          "id": "w1",
          "step": "borrow",
          "bar": 11,
          "beat": 1,
          "say": "サビの IV（{c:F}）を同主短調から借りた {c:Fm6} に変えると、メロディの {n:G} が9度として切なく響きます。",
          "picks": [
            {
              "c": "Fm6",
              "best": true
            },
            {
              "c": "Fm7"
            }
          ]
        },
        {
          "id": "v1",
          "step": "review"
        }
      ]
    },
    "harm": [
      {
        "id": "h1",
        "step": "cad",
        "bar": 8,
        "beat": 1,
        "say": "最後の音 {n:D} は V の音です。V で区切ると、まだ続く感じになります。",
        "picks": [
          {
            "c": "G",
            "best": true
          },
          {
            "c": "C"
          }
        ]
      },
      {
        "id": "h2",
        "step": "cad",
        "bar": 15,
        "beat": 1,
        "say": "曲の終わりです。最後の音 {n:C} を含む I で終わります。",
        "picks": [
          {
            "c": "C",
            "best": true
          },
          {
            "c": "G",
            "bad": true,
            "why": "{n:C} は V のコードの音ではなく、ぶつかります。"
          }
        ]
      },
      {
        "id": "h3",
        "step": "rhythm",
        "say": "1小節に1つが基本です。14小節目だけ、2拍ずつにします。"
      },
      {
        "id": "h4",
        "step": "prim",
        "bar": 6,
        "beat": 1,
        "say": "骨格の音は {n:C} と {n:E} です。I で安定させます。",
        "picks": [
          {
            "c": "C",
            "best": true
          },
          {
            "c": "G",
            "bad": true,
            "why": "{n:C} が V のコードの音とぶつかります。"
          }
        ]
      },
      {
        "id": "h5",
        "step": "prim",
        "bar": 9,
        "beat": 1,
        "say": "骨格の音は {n:C} です。{n:C} を含むのは I と IV です。終わりが近い所なので、どちらがよいでしょう。",
        "picks": [
          {
            "c": "C",
            "best": true
          },
          {
            "c": "G",
            "bad": true,
            "why": "{n:C} が V のコードの音とぶつかります。"
          }
        ]
      },
      {
        "id": "h6",
        "step": "prim",
        "bar": 11,
        "beat": 1,
        "say": "骨格の音は {n:F} です。ここで初めて IV に上がります。",
        "picks": [
          {
            "c": "F",
            "best": true
          },
          {
            "c": "C",
            "bad": true,
            "why": "{n:F} が、I のコードの {n:E} と半音でぶつかります。"
          }
        ]
      },
      {
        "id": "h7",
        "step": "prim",
        "bar": 12,
        "beat": 1,
        "say": "骨格の音は {n:F} です。{n:F} を含むコードを選びます。",
        "picks": [
          {
            "c": "F",
            "best": true
          },
          {
            "c": "G7"
          },
          {
            "c": "C",
            "bad": true,
            "why": "{n:F} が、I のコードの {n:E} と半音でぶつかります。"
          }
        ]
      },
      {
        "id": "h8",
        "step": "prim",
        "bar": 14,
        "beat": 3,
        "say": "骨格の音は {n:D} です。最後の I に向かう V7 を置きます。",
        "picks": [
          {
            "c": "G7",
            "best": true
          },
          {
            "c": "C"
          }
        ]
      },
      {
        "id": "h9",
        "step": "flow"
      },
      {
        "id": "h10",
        "step": "widen",
        "bar": 9,
        "beat": 1,
        "need": "C",
        "say": "I を、同じ機能の VIm か IIIm に替えます。メロディと合うほうを選びます。",
        "picks": [
          {
            "c": "Am",
            "best": true
          },
          {
            "c": "Em",
            "bad": true,
            "why": "メロディの {n:C} が、IIIm の {n:B} と半音でぶつかります。"
          }
        ]
      },
      {
        "id": "h11",
        "step": "widen",
        "bar": 5,
        "beat": 1,
        "need": "C",
        "say": "ここも I を VIm か IIIm に替えます。メロディの {n:G} と {n:E} を両方含むほうを選びます。",
        "picks": [
          {
            "c": "Em",
            "best": true
          },
          {
            "c": "Am"
          }
        ]
      },
      {
        "id": "h12",
        "step": "color",
        "bar": 6,
        "beat": 1,
        "need": "C",
        "needNext": "G7",
        "say": "次の {c:G7} へ向かう {c:D7} を置くと、流れに勢いが出ます。",
        "picks": [
          {
            "c": "D7",
            "best": true
          },
          {
            "c": "C6"
          }
        ]
      },
      {
        "id": "h13",
        "step": "color",
        "bar": 11,
        "beat": 1,
        "need": "F",
        "say": "IV に6度や7度を足して色を付けます。",
        "picks": [
          {
            "c": "F6",
            "best": true
          },
          {
            "c": "Fmaj7"
          },
          {
            "c": "C7",
            "bad": true,
            "why": "メロディの {n:F} が、{c:C7} の {n:E} と半音でぶつかります。"
          }
        ]
      }
    ],
    "jazz": {
      "label": "ジャズ風",
      "desc": "スウィング・ジャズ風：裏コードでベースを半音下行させ、9th・13th・#9 で華やかな響きにします。",
      "steps": [
        "chrom",
        "seventh",
        "review"
      ],
      "tasks": [
        {
          "id": "x1",
          "step": "chrom",
          "bar": 6,
          "beat": 3,
          "say": "入門で作った {c:D7} を裏コードの {c:Ab7} に替えると、ベースが {n:A}（{c:Am7}）→ {n:A♭} → {n:G} と半音で滑らかに降ります。",
          "picks": [
            {
              "c": "Ab7",
              "best": true
            }
          ]
        },
        {
          "id": "s1",
          "step": "seventh",
          "bar": 1,
          "beat": 1,
          "say": "冒頭の {c:C} を {c:Cmaj9} にし、メロディの長い {n:G} にジャズらしい広がりを与えます。",
          "picks": [
            {
              "c": "Cmaj9",
              "best": true
            },
            {
              "c": "Cmaj7"
            }
          ]
        },
        {
          "id": "s2",
          "step": "seventh",
          "bar": 7,
          "beat": 1,
          "say": "7小節目の {c:G9} に #9度（異名同音の {n:B♭}）を足した {c:G7(#9)} を入れると、ブルージーなスパイスが効きます。",
          "picks": [
            {
              "c": "G7#9",
              "best": true
            },
            {
              "c": "G13"
            }
          ]
        },
        {
          "id": "s3",
          "step": "seventh",
          "bar": 8,
          "beat": 1,
          "say": "続く8小節目の {c:G7} は、次のマイナーコード（{c:Am9}）へ強く引き寄せる {c:G7(b9)} にします。",
          "picks": [
            {
              "c": "G7b9",
              "best": true
            },
            {
              "c": "G7#9"
            }
          ]
        },
        {
          "id": "s4",
          "step": "seventh",
          "bar": 9,
          "beat": 1,
          "say": "9小節目の {c:Am7} に9度（{n:B}）を足した {c:Am9} にして、後半の響きを深めます。",
          "picks": [
            {
              "c": "Am9",
              "best": true
            }
          ]
        },
        {
          "id": "s5",
          "step": "seventh",
          "bar": 15,
          "beat": 1,
          "say": "最後の着地も {c:Cmaj9} にして、余韻を洗練させます。",
          "picks": [
            {
              "c": "Cmaj9",
              "best": true
            },
            {
              "c": "C6"
            }
          ]
        },
        {
          "id": "v1",
          "step": "review"
        }
      ]
    },
    "bossa": {
      "label": "ボサノバ風",
      "desc": "ボサノバ風：冒頭の4小節クリシェを活かしつつ、主音ペダルと6th・Fm6終止で穏やかにまとめます。",
      "steps": [
        "setup",
        "bass",
        "seventh",
        "cadence",
        "review"
      ],
      "baseMods": [
        {
          "bar": 11,
          "beat": 1,
          "c": {
            "root": "F",
            "q": ""
          }
        },
        {
          "bar": 12,
          "beat": 1,
          "c": {
            "root": "F",
            "q": ""
          }
        },
        {
          "bar": 12,
          "beat": 3,
          "c": {
            "root": "F",
            "q": ""
          }
        },
        {
          "bar": 14,
          "beat": 3,
          "c": {
            "root": "G",
            "q": "7"
          }
        },
        {
          "bar": 14,
          "beat": 4,
          "c": {
            "root": "G",
            "q": "7"
          }
        }
      ],
      "tasks": [
        {
          "id": "r1",
          "step": "setup",
          "spots": [
            {
              "bar": 11,
              "beat": 1
            },
            {
              "bar": 14,
              "beat": 3
            }
          ],
          "say": "【土台の調整】ボサノバの穏やかさを保つため、後半の半音進行やバックドア終止をあらかじめシンプルな土台に戻してあります。"
        },
        {
          "id": "b1",
          "step": "bass",
          "bar": 8,
          "beat": 1,
          "say": "8小節目の {c:G7} を分数コード {c:F/G}（IV/V）にすると、強い緊張が和らいで柔らかな折り返しになります。",
          "picks": [
            {
              "c": "F/G",
              "best": true
            },
            {
              "c": "G7/B"
            }
          ]
        },
        {
          "id": "b2",
          "step": "bass",
          "bar": 11,
          "beat": 1,
          "say": "11小節目の {c:F} を主音ペダルの {c:F/C} にして、ベースの起伏を抑えたボサノバらしい落ち着きを作ります。",
          "picks": [
            {
              "c": "F/C",
              "best": true
            },
            {
              "c": "F/A"
            }
          ]
        },
        {
          "id": "s1",
          "step": "seventh",
          "bar": 13,
          "beat": 1,
          "say": "13小節目の {c:C/G} を、ボサノバの代名詞である温かい {c:C6} に替えます。",
          "picks": [
            {
              "c": "C6",
              "best": true
            },
            {
              "c": "Cmaj7"
            }
          ]
        },
        {
          "id": "k1",
          "step": "cadence",
          "bar": 14,
          "beat": 3,
          "say": "曲の最後は {c:Fm6}（IVm6 → I）で、少し切なく洒落たボサノバの余韻を作ります。",
          "picks": [
            {
              "c": "Fm6",
              "best": true
            },
            {
              "c": "F"
            }
          ]
        },
        {
          "id": "s2",
          "step": "seventh",
          "bar": 15,
          "beat": 1,
          "say": "最後の着地も温かい {c:C6} にして締めくくります。",
          "picks": [
            {
              "c": "C6",
              "best": true
            },
            {
              "c": "Cmaj9"
            }
          ]
        },
        {
          "id": "v1",
          "step": "review"
        }
      ]
    },
    "country": {
      "label": "カントリー風",
      "desc": "カントリー風：長7度や暗い借用和音を外し、add9・6th・13thとアーメン終止で陽気なドライブ感を出します。",
      "steps": [
        "setup",
        "seventh",
        "cadence",
        "review"
      ],
      "baseMods": [
        {
          "bar": 2,
          "beat": 1,
          "c": {
            "root": "C",
            "q": ""
          }
        },
        {
          "bar": 3,
          "beat": 1,
          "c": {
            "root": "C",
            "q": ""
          }
        },
        {
          "bar": 4,
          "beat": 1,
          "c": {
            "root": "C",
            "q": ""
          }
        },
        {
          "bar": 11,
          "beat": 1,
          "c": {
            "root": "F",
            "q": ""
          }
        },
        {
          "bar": 12,
          "beat": 1,
          "c": {
            "root": "F",
            "q": ""
          }
        },
        {
          "bar": 12,
          "beat": 3,
          "c": {
            "root": "F",
            "q": ""
          }
        },
        {
          "bar": 14,
          "beat": 3,
          "c": {
            "root": "G",
            "q": "7"
          }
        },
        {
          "bar": 14,
          "beat": 4,
          "c": {
            "root": "G",
            "q": "7"
          }
        },
        {
          "bar": 9,
          "beat": 1,
          "c": {
            "root": "C",
            "q": ""
          }
        }
      ],
      "tasks": [
        {
          "id": "r1",
          "step": "setup",
          "spots": [
            {
              "bar": 2,
              "beat": 1
            },
            {
              "bar": 11,
              "beat": 1
            }
          ],
          "say": "【土台の調整】カントリーの陽気さを活かすため、都会的なクリシェやマイナー代理（{c:Am7}）、暗い借用和音（{c:Fm6}）・半音進行を明るい基本コードに戻してあります。"
        },
        {
          "id": "s1",
          "step": "seventh",
          "bar": 1,
          "beat": 1,
          "say": "冒頭の {c:C} を開放的な {c:Cadd9} にして、明るく大らかなスタートにします。",
          "picks": [
            {
              "c": "Cadd9",
              "best": true
            },
            {
              "c": "C6"
            }
          ]
        },
        {
          "id": "s2",
          "step": "seventh",
          "bar": 8,
          "beat": 1,
          "say": "8小節目の {c:G7} に9度を足した {c:G9} にして、軽快な推進力をつけます。",
          "picks": [
            {
              "c": "G9",
              "best": true
            },
            {
              "c": "G13"
            }
          ]
        },
        {
          "id": "s3",
          "step": "seventh",
          "bar": 11,
          "beat": 1,
          "say": "サビの {c:F} は素朴な {c:F6} にすると、カントリーらしい温かい泥臭さが出ます。",
          "picks": [
            {
              "c": "F6",
              "best": true
            },
            {
              "c": "Fadd9"
            }
          ]
        },
        {
          "id": "k1",
          "step": "cadence",
          "bar": 14,
          "beat": 3,
          "say": "曲の最後も V7 ではなく IV の {c:F} を置き、アーメン終止（変格終止）で大らかに終わります。",
          "picks": [
            {
              "c": "F",
              "best": true
            },
            {
              "c": "Fm6"
            }
          ]
        },
        {
          "id": "v1",
          "step": "review"
        }
      ]
    },
    "rock": {
      "label": "ロック風",
      "desc": "ロック風：骨太な三和音を土台に、♭VII（B♭）の力強い借用和音と sus4 でダイナミックに仕上げます。",
      "steps": [
        "setup",
        "borrow",
        "seventh",
        "review"
      ],
      "baseMods": [
        {
          "bar": 2,
          "beat": 1,
          "c": {
            "root": "C",
            "q": ""
          }
        },
        {
          "bar": 3,
          "beat": 1,
          "c": {
            "root": "C",
            "q": ""
          }
        },
        {
          "bar": 4,
          "beat": 1,
          "c": {
            "root": "C",
            "q": ""
          }
        },
        {
          "bar": 5,
          "beat": 1,
          "c": {
            "root": "C",
            "q": ""
          }
        },
        {
          "bar": 11,
          "beat": 1,
          "c": {
            "root": "F",
            "q": ""
          }
        },
        {
          "bar": 12,
          "beat": 1,
          "c": {
            "root": "F",
            "q": ""
          }
        },
        {
          "bar": 12,
          "beat": 3,
          "c": {
            "root": "F",
            "q": ""
          }
        },
        {
          "bar": 14,
          "beat": 3,
          "c": {
            "root": "G",
            "q": "7"
          }
        },
        {
          "bar": 14,
          "beat": 4,
          "c": {
            "root": "G",
            "q": "7"
          }
        }
      ],
      "tasks": [
        {
          "id": "r1",
          "step": "setup",
          "spots": [
            {
              "bar": 2,
              "beat": 1
            },
            {
              "bar": 11,
              "beat": 1
            }
          ],
          "say": "【土台の調整】ロックのストレートな勢いを活かすため、細かいクリシェや暗い借用和音・半音進行をあらかじめ三和音に戻してあります。"
        },
        {
          "id": "w1",
          "step": "borrow",
          "bar": 11,
          "beat": 1,
          "say": "サビの {c:F} の代わりに三和音の {c:Bb}（♭VII）を借りると、一気に力強いロックのサビに変わります。",
          "picks": [
            {
              "c": "Bb",
              "best": true
            },
            {
              "c": "Bb7"
            }
          ]
        },
        {
          "id": "s1",
          "step": "seventh",
          "bar": 8,
          "beat": 1,
          "say": "折り返しの {c:G7} を {c:G7sus4} にして、後半へ向けたエネルギーを溜めます。",
          "picks": [
            {
              "c": "G7sus4",
              "best": true
            },
            {
              "c": "G7#9"
            }
          ]
        },
        {
          "id": "s2",
          "step": "seventh",
          "bar": 14,
          "beat": 3,
          "say": "最後の {c:G7} も {c:G7sus4} にすると、解決を焦らすスタジアム・ロック風のエンディングになります。",
          "picks": [
            {
              "c": "G7sus4",
              "best": true
            },
            {
              "c": "G9"
            }
          ]
        },
        {
          "id": "v1",
          "step": "review"
        }
      ]
    }
  },
  "amazing": {
    "basic": {
      "label": "リハモ入門",
      "desc": "3拍子のゆったりした旋律に、基本の手法を順番に重ねて美しい土台を作ります。",
      "steps": [
        "read",
        "seventh",
        "func",
        "bass",
        "toward",
        "borrow",
        "review"
      ],
      "tasks": [
        {
          "id": "r1",
          "step": "read",
          "spots": [
            {
              "bar": 8,
              "beat": 1
            },
            {
              "bar": 15,
              "beat": 1,
              "end": true
            }
          ],
          "say": "8小節目は {c:G7}（V7）で続きを待ち、15小節目は {c:C}（I）で落ち着きます。"
        },
        {
          "id": "s1",
          "step": "seventh",
          "bar": 3,
          "beat": 1,
          "say": "3小節目の {c:F} に長7度を足して {c:Fmaj7} にします。メロディの {n:C}・{n:A} が柔らかく包まれます。",
          "picks": [
            {
              "c": "Fmaj7",
              "best": true
            },
            {
              "c": "F6"
            }
          ]
        },
        {
          "id": "s2",
          "step": "seventh",
          "bar": 7,
          "beat": 1,
          "say": "7小節目の {c:G} を {c:G7sus4} にすると、3拍子ならではのゆったりした浮遊感が出ます。",
          "picks": [
            {
              "c": "G7sus4",
              "best": true
            },
            {
              "c": "G7"
            }
          ]
        },
        {
          "id": "f1",
          "step": "func",
          "bar": 9,
          "beat": 1,
          "say": "後半の入り（9小節目）の I を、同じ機能（T）の {c:Am7} に替えて切ない表情にします。",
          "picks": [
            {
              "c": "Am7",
              "best": true
            },
            {
              "c": "Em7"
            }
          ]
        },
        {
          "id": "f2",
          "step": "func",
          "bar": 12,
          "beat": 1,
          "say": "12小節目の I を {c:Em7} に替えると、メロディの {n:G} が短3度になり澄んだ響きになります。",
          "picks": [
            {
              "c": "Em7",
              "best": true
            },
            {
              "c": "Am7"
            }
          ]
        },
        {
          "id": "b1",
          "step": "bass",
          "bar": 4,
          "beat": 1,
          "say": "4小節目の {c:C} を転回形 {c:C/E} にすると、前の {c:Fmaj7} からベースが {n:F} → {n:E} と滑らかに下がります。",
          "picks": [
            {
              "c": "C/E",
              "best": true
            },
            {
              "c": "C/G"
            }
          ]
        },
        {
          "id": "t1",
          "step": "toward",
          "bar": 6,
          "beat": 1,
          "say": "次の {c:G7sus4} に向けて、6小節目を II–V の {c:D7}（V7/V）にすると推進力が生まれます。",
          "picks": [
            {
              "c": "D7",
              "best": true
            },
            {
              "c": "Am7>D7"
            }
          ]
        },
        {
          "id": "w1",
          "step": "borrow",
          "bar": 11,
          "beat": 1,
          "say": "後半の盛り上がり（11小節目）に同主短調から {c:Fm6} を借りてくると、胸を打つ深い余韻が出ます。",
          "picks": [
            {
              "c": "Fm6",
              "best": true
            },
            {
              "c": "Fm7"
            }
          ]
        },
        {
          "id": "b2",
          "step": "bass",
          "bar": 14,
          "beat": 1,
          "say": "曲の最後（14小節目）の {c:G7} を {c:F/G}（IV/V）にすると、讃美歌らしい大らかで優しい終わり方になります。",
          "picks": [
            {
              "c": "F/G",
              "best": true
            },
            {
              "c": "G7/B"
            }
          ]
        },
        {
          "id": "v1",
          "step": "review"
        }
      ]
    },
    "neosoul": {
      "label": "ネオソウル風",
      "desc": "ゴスペル由来の3拍子ネオソウル：add9・maj9・m9 の浮遊感と、♭VII7・IV/V・バックドアII–V で濃厚に仕上げます。",
      "steps": [
        "setup",
        "seventh",
        "bass",
        "borrow",
        "chrom",
        "review"
      ],
      "baseMods": [
        {
          "bar": 14,
          "beat": 1,
          "c": {
            "root": "G",
            "q": "7"
          }
        }
      ],
      "tasks": [
        {
          "id": "r1",
          "step": "setup",
          "spots": [
            {
              "bar": 14,
              "beat": 1
            }
          ],
          "say": "【土台の調整】最後に裏コード終止（{c:Db7} → {c:Cmaj9}）を入れるため、14小節目を {c:G7} に戻してあります。"
        },
        {
          "id": "s1",
          "step": "seventh",
          "bar": 1,
          "beat": 1,
          "say": "冒頭の {c:C} を {c:Cadd9} にして、ゴスペル・ネオソウルらしい温かい広がりを作ります。",
          "picks": [
            {
              "c": "Cadd9",
              "best": true
            },
            {
              "c": "C6"
            }
          ]
        },
        {
          "id": "s2",
          "step": "seventh",
          "bar": 3,
          "beat": 1,
          "say": "3小節目の {c:Fmaj7} に9度を足した {c:Fmaj9} にし、浮遊感を深めます。",
          "picks": [
            {
              "c": "Fmaj9",
              "best": true
            }
          ]
        },
        {
          "id": "s3",
          "step": "seventh",
          "bar": 9,
          "beat": 1,
          "say": "9小節目の {c:Am7} も9度を足した {c:Am9} にして、メロウな響きにします。",
          "picks": [
            {
              "c": "Am9",
              "best": true
            }
          ]
        },
        {
          "id": "b1",
          "step": "bass",
          "bar": 8,
          "beat": 1,
          "say": "8小節目の {c:G7} を {c:F/G}（IV/V）にすると、ゴスペル定番の優しいドミナントになります。",
          "picks": [
            {
              "c": "F/G",
              "best": true
            },
            {
              "c": "G7/B"
            }
          ]
        },
        {
          "id": "w1",
          "step": "borrow",
          "bar": 13,
          "beat": 1,
          "say": "13小節目の {c:C} を借用和音 {c:Abmaj7}（♭VImaj7）に差し替えると、ドラマチックな転調感が生まれます。",
          "picks": [
            {
              "c": "Abmaj7",
              "best": true
            },
            {
              "c": "Ebmaj7"
            }
          ]
        },
        {
          "id": "x1",
          "step": "chrom",
          "bar": 14,
          "beat": 1,
          "say": "14小節目の {c:G7} を裏コードの {c:Db7} に替えると、ベースが半音で滑らかに降りて現代R&Bらしく着地します。",
          "picks": [
            {
              "c": "Db7",
              "best": true
            }
          ]
        },
        {
          "id": "s4",
          "step": "seventh",
          "bar": 15,
          "beat": 1,
          "say": "最後の着地も {c:Cmaj9} にして、美しい余韻を残します。",
          "picks": [
            {
              "c": "Cmaj9",
              "best": true
            },
            {
              "c": "C6"
            }
          ]
        },
        {
          "id": "v1",
          "step": "review"
        }
      ]
    },
    "country": {
      "label": "カントリー風",
      "desc": "カントリー・ワルツ風：maj7や暗い借用和音を外して素朴な6th・add9にし、主音ペダルとアーメン終止で温かく仕上げます。",
      "steps": [
        "setup",
        "seventh",
        "bass",
        "review"
      ],
      "baseMods": [
        {
          "bar": 7,
          "beat": 1,
          "c": {
            "root": "G",
            "q": ""
          }
        },
        {
          "bar": 11,
          "beat": 1,
          "c": {
            "root": "F",
            "q": ""
          }
        },
        {
          "bar": 12,
          "beat": 1,
          "c": {
            "root": "C",
            "q": ""
          }
        },
        {
          "bar": 9,
          "beat": 1,
          "c": {
            "root": "C",
            "q": ""
          }
        }
      ],
      "tasks": [
        {
          "id": "r1",
          "step": "setup",
          "spots": [
            {
              "bar": 7,
              "beat": 1
            },
            {
              "bar": 11,
              "beat": 1
            }
          ],
          "say": "【土台の調整】カントリー・ワルツの素朴な明るさを保つため、sus4・マイナー代理（{c:Am7}）・暗い借用和音（{c:Fm6}）を明るい基本コードに戻してあります。"
        },
        {
          "id": "s1",
          "step": "seventh",
          "bar": 3,
          "beat": 1,
          "say": "3小節目の {c:Fmaj7} を素朴で温かい {c:F6} に替えて泥臭さを出します。",
          "picks": [
            {
              "c": "F6",
              "best": true
            },
            {
              "c": "Fadd9"
            }
          ]
        },
        {
          "id": "s2",
          "step": "seventh",
          "bar": 5,
          "beat": 1,
          "say": "5小節目の {c:C} を開放的な {c:Cadd9} にして、アコースティックな広がりを作ります。",
          "picks": [
            {
              "c": "Cadd9",
              "best": true
            },
            {
              "c": "C6"
            }
          ]
        },
        {
          "id": "s3",
          "step": "seventh",
          "bar": 8,
          "beat": 1,
          "say": "8小節目の {c:G7} に9度を足した {c:G9} で軽快なワルツの推進力を出します。",
          "picks": [
            {
              "c": "G9",
              "best": true
            },
            {
              "c": "G13"
            }
          ]
        },
        {
          "id": "b1",
          "step": "bass",
          "bar": 11,
          "beat": 1,
          "say": "11小節目の {c:F} を主音ペダルの {c:F/C} にすると、素朴で安定したカントリーの伴奏感になります。",
          "picks": [
            {
              "c": "F/C",
              "best": true
            },
            {
              "c": "F/A"
            }
          ]
        },
        {
          "id": "v1",
          "step": "review"
        }
      ]
    },
    "jpop": {
      "label": "J-POP風",
      "desc": "J-POPバラード風：add9の透明感と IIm7 の切なさ、IV/V終止で王道の3拍子バラードに仕上げます。",
      "steps": [
        "setup",
        "seventh",
        "func",
        "bass",
        "review"
      ],
      "baseMods": [
        {
          "bar": 14,
          "beat": 1,
          "c": {
            "root": "G",
            "q": "7"
          }
        }
      ],
      "tasks": [
        {
          "id": "r1",
          "step": "setup",
          "spots": [
            {
              "bar": 14,
              "beat": 1
            }
          ],
          "say": "【土台の調整】最後にJ-POP定番の {c:F/G}（IV/V）終止を入れるため、14小節目を {c:G7} に戻してあります。"
        },
        {
          "id": "s1",
          "step": "seventh",
          "bar": 1,
          "beat": 1,
          "say": "冒頭の {c:C} を {c:Cadd9} にして、透き通るようなJ-POPバラードのイントロにします。",
          "picks": [
            {
              "c": "Cadd9",
              "best": true
            },
            {
              "c": "C6"
            }
          ]
        },
        {
          "id": "s2",
          "step": "seventh",
          "bar": 5,
          "beat": 1,
          "say": "5小節目も {c:Cadd9} にして、透明感を統一します。",
          "picks": [
            {
              "c": "Cadd9",
              "best": true
            },
            {
              "c": "Cmaj7"
            }
          ]
        },
        {
          "id": "f1",
          "step": "func",
          "bar": 13,
          "beat": 1,
          "say": "13小節目の {c:C} を {c:Am7} に替えると、最後の終止へ向けて切なさが高まります。",
          "picks": [
            {
              "c": "Am7",
              "best": true
            },
            {
              "c": "Em7",
            "bad": true,
            "why": "メロディの {n:C} が、{c:Em7} の {n:B} と半音でぶつかります。"
            }
          ]
        },
        {
          "id": "b1",
          "step": "bass",
          "bar": 14,
          "beat": 1,
          "say": "14小節目の {c:G7} を {c:F/G}（IV/V）にして、優しいサビ終わりで締めくくります。",
          "picks": [
            {
              "c": "F/G",
              "best": true
            },
            {
              "c": "G7/B"
            }
          ]
        },
        {
          "id": "v1",
          "step": "review"
        }
      ]
    }
  },
  "greensleeves": {
    "basic": {
      "label": "リハモ入門",
      "desc": "短調（マイナーキー）ならではの 4和音化・♭9・代理・マイナーII–V を順番に体験して土台を作ります。",
      "steps": [
        "read",
        "seventh",
        "func",
        "bass",
        "toward",
        "review"
      ],
      "tasks": [
        {
          "id": "r1",
          "step": "read",
          "spots": [
            {
              "bar": 8,
              "beat": 1
            },
            {
              "bar": 15,
              "beat": 1,
              "end": true
            }
          ],
          "say": "8小節目は {c:G7}（V7）で続きを待ち、15小節目は {c:Cm}（Im）で落ち着きます。"
        },
        {
          "id": "s1",
          "step": "seventh",
          "bar": 1,
          "beat": 1,
          "say": "冒頭の {c:Cm} に短7度を足して {c:Cm7} にすると、柔らかく洗練された短調の響きになります。",
          "picks": [
            {
              "c": "Cm7",
              "best": true
            },
            {
              "c": "Cm6"
            }
          ]
        },
        {
          "id": "s2",
          "step": "seventh",
          "bar": 2,
          "beat": 1,
          "say": "2小節目の {c:Eb}（♭III）に長7度を足して {c:Ebmaj7} にすると、短調の中に美しい光が差します。",
          "picks": [
            {
              "c": "Ebmaj7",
              "best": true
            },
            {
              "c": "Eb6"
            }
          ]
        },
        {
          "id": "s3",
          "step": "seventh",
          "bar": 7,
          "beat": 1,
          "say": "7小節目の {c:G7}（V7）に♭9度を足して {c:G7(b9)} にすると、短調特有のドラマチックな緊張感が生まれます。",
          "picks": [
            {
              "c": "G7b9",
              "best": true
            },
            {
              "c": "G7#9"
            }
          ]
        },
        {
          "id": "f1",
          "step": "func",
          "bar": 5,
          "beat": 1,
          "say": "5小節目の {c:Cm} を同じ機能（T）の {c:Ebmaj7} に替えて、短調の中に柔らかな表情を作ります。",
          "picks": [
            {
              "c": "Ebmaj7",
              "best": true
            }
          ]
        },
        {
          "id": "b1",
          "step": "bass",
          "bar": 6,
          "beat": 1,
          "say": "6小節目の {c:Cm} を転回形 {c:Cm/Eb} にすると、前の {c:Ebmaj7} からベースを保って滑らかに繋がります。",
          "picks": [
            {
              "c": "Cm/Eb",
              "best": true
            },
            {
              "c": "Cm/G"
            }
          ]
        },
        {
          "id": "t1",
          "step": "toward",
          "bar": 13,
          "beat": 1,
          "say": "14小節目の {c:G7}（V7）へ向けて、13小節目の後半に {c:D7}（V7/V）を差し込むと、終止への推進力が生まれます。",
          "picks": [
            {
              "c": "Cm>D7",
              "best": true
            },
            {
              "c": "D7"
            }
          ]
        },
        {
          "id": "v1",
          "step": "review"
        }
      ]
    },
    "jazz": {
      "label": "ジャズ風",
      "desc": "マイナー・ジャズ風：m9・maj9 の浮遊感と、マイナーII–V（IIm7(♭5)→V7(♭9)）、裏コード（♭II7→Im）で大人びた響きにします。",
      "steps": [
        "seventh",
        "toward",
        "chrom",
        "review"
      ],
      "tasks": [
        {
          "id": "s1",
          "step": "seventh",
          "bar": 1,
          "beat": 1,
          "say": "冒頭の {c:Cm7} に9度を足した {c:Cm9} にして、ジャズらしい深みを出します。",
          "picks": [
            {
              "c": "Cm9",
              "best": true
            }
          ]
        },
        {
          "id": "s2",
          "step": "seventh",
          "bar": 2,
          "beat": 1,
          "say": "2小節目の {c:Ebmaj7} にも9度を足して {c:Ebmaj9} にすると、洗練された広がりが生まれます。",
          "picks": [
            {
              "c": "Ebmaj9",
              "best": true
            },
            {
              "c": "Eb6"
            }
          ]
        },
        {
          "id": "s3",
          "step": "seventh",
          "bar": 9,
          "beat": 1,
          "say": "後半の入り（9小節目）の {c:Eb} も {c:Ebmaj9} にして響きを統一します。",
          "picks": [
            {
              "c": "Ebmaj9",
              "best": true
            },
            {
              "c": "Ebmaj7"
            }
          ]
        },
        {
          "id": "t1",
          "step": "toward",
          "bar": 4,
          "beat": 1,
          "say": "5小節目の {c:Ebmaj7} に向かう II–V（{c:Fm7}–{c:Bb7}）を差し込み、ジャズの推進力を作ります。",
          "picks": [
            {
              "c": "Fm7>Bb7",
              "best": true
            },
            {
              "c": "Gm>Bb7"
            }
          ]
        },
        {
          "id": "x1",
          "step": "chrom",
          "bar": 8,
          "beat": 1,
          "say": "8小節目の {c:G7} を裏コード（{c:Db7}）に替えると、ベースが半音で滑らかに動きます。",
          "picks": [
            {
              "c": "Db7",
              "best": true
            }
          ]
        },
        {
          "id": "k1",
          "step": "chrom",
          "bar": 14,
          "beat": 1,
          "say": "最後の {c:G7} も裏コードの {c:Db7} に替えると、ベースが {n:D♭} → {n:C} と半音下行して粋に終わります。",
          "picks": [
            {
              "c": "Db7",
              "best": true
            }
          ]
        },
        {
          "id": "s4",
          "step": "seventh",
          "bar": 15,
          "beat": 1,
          "say": "最後の着地を {c:Cm6} にすると、マイナー・ジャズ定番の渋い余韻が残ります。",
          "picks": [
            {
              "c": "Cm6",
              "best": true
            },
            {
              "c": "Cm7"
            }
          ]
        },
        {
          "id": "v1",
          "step": "review"
        }
      ]
    },
    "bossa": {
      "label": "ボサノバ風",
      "desc": "マイナー・ボサノバ風：m6・m(maj7) の哀愁と、ベースを滑らかに繋ぐ転回形・変格終止で穏やかにまとめます。",
      "steps": [
        "setup",
        "seventh",
        "bass",
        "cadence",
        "review"
      ],
      "baseMods": [
        {
          "bar": 1,
          "beat": 1,
          "c": {
            "root": "C",
            "q": "m"
          }
        }
      ],
      "tasks": [
        {
          "id": "r1",
          "step": "setup",
          "spots": [
            {
              "bar": 1,
              "beat": 1
            }
          ],
          "say": "【土台の調整】冒頭にボサノバらしい温かい {c:Cm6} を置くため、1小節目をいったん {c:Cm} に戻してあります。"
        },
        {
          "id": "s1",
          "step": "seventh",
          "bar": 1,
          "beat": 1,
          "say": "冒頭の {c:Cm} を {c:Cm6} にすると、マイナー・ボサノバ特有の哀愁と温かみが生まれます。",
          "picks": [
            {
              "c": "Cm6",
              "best": true
            },
            {
              "c": "Cm7"
            }
          ]
        },
        {
          "id": "s2",
          "step": "seventh",
          "bar": 2,
          "beat": 1,
          "say": "2小節目の {c:Ebmaj7} を {c:Eb6} に替えて、全体を柔らかな6thの響きで揃えます。",
          "picks": [
            {
              "c": "Eb6",
              "best": true
            },
            {
              "c": "Ebmaj9"
            }
          ]
        },
        {
          "id": "b1",
          "step": "bass",
          "bar": 3,
          "beat": 1,
          "say": "3小節目の {c:Bb} を転回形 {c:Bb/D} にすると、ベースが {n:E♭} → {n:D} → {n:G} と上品に動きます。",
          "picks": [
            {
              "c": "Bb/D",
              "best": true
            },
            {
              "c": "Bb/F"
            }
          ]
        },
        {
          "id": "s3",
          "step": "seventh",
          "bar": 15,
          "beat": 1,
          "say": "最後の着地も {c:Cm6} にして、静かに余韻を残して終わります。",
          "picks": [
            {
              "c": "Cm6",
              "best": true
            },
            {
              "c": "CmM7"
            }
          ]
        },
        {
          "id": "v1",
          "step": "review"
        }
      ]
    },
    "rock": {
      "label": "ロック風",
      "desc": "マイナー・ロック風：ドリアンの IV（メジャーコード）借用と sus4 で、力強く幻想的なブリティッシュ・ロック風に仕上げます。",
      "steps": [
        "setup",
        "borrow",
        "seventh",
        "review"
      ],
      "baseMods": [
        {
          "bar": 1,
          "beat": 1,
          "c": {
            "root": "C",
            "q": "m"
          }
        },
        {
          "bar": 2,
          "beat": 1,
          "c": {
            "root": "E♭",
            "q": ""
          }
        },
        {
          "bar": 5,
          "beat": 1,
          "c": {
            "root": "C",
            "q": "m"
          }
        },
        {
          "bar": 6,
          "beat": 1,
          "c": {
            "root": "C",
            "q": "m"
          }
        },
        {
          "bar": 7,
          "beat": 1,
          "c": {
            "root": "G",
            "q": "7"
          }
        },
        {
          "bar": 13,
          "beat": 1,
          "c": {
            "root": "F",
            "q": "m"
          }
        },
        {
          "bar": 13,
          "beat": 3,
          "c": {
            "root": "F",
            "q": "m"
          }
        }
      ],
      "tasks": [
        {
          "id": "r1",
          "step": "setup",
          "spots": [
            {
              "bar": 1,
              "beat": 1
            },
            {
              "bar": 7,
              "beat": 1
            }
          ],
          "say": "【土台の調整】ロックの力強い輪郭を出すため、入門の 7th・maj7・♭9 をあらかじめシンプルな三和音に戻してあります。"
        },
        {
          "id": "w1",
          "step": "borrow",
          "bar": 13,
          "beat": 1,
          "say": "13小節目の IVm（{c:Fm}）の代わりに、ドリアン・スケール由来の {c:F7}（IV7）を借りると、ブリティッシュ・ロック特有の幻想的な力強さが出ます。",
          "picks": [
            {
              "c": "F7",
              "best": true
            }
          ]
        },
        {
          "id": "s0",
          "step": "seventh",
          "bar": 8,
          "beat": 1,
          "say": "8小節目の {c:G7} を {c:G7sus4} にすると、解決を焦らす力強いロックの折り返しになります。",
          "picks": [
            {
              "c": "G7sus4",
              "best": true
            }
          ]
        },
        {
          "id": "s1",
          "step": "seventh",
          "bar": 14,
          "beat": 1,
          "say": "14小節目の {c:G7} に #9度を足した {c:G7(#9)}（ロック定番のブルージーなコード）で、力強く締めくくります。",
          "picks": [
            {
              "c": "G7#9",
              "best": true
            },
            {
              "c": "G7b9"
            }
          ]
        },
        {
          "id": "v1",
          "step": "review"
        }
      ]
    }
  }
};
