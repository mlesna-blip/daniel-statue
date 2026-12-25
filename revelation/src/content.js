// Revelation Timeline landing — content. Sources: the Bible (KJV wording) and historians only.
// ---------------------------------------------------------------- chronological timeline (AD 31 -> the End)
// Piecewise-linear year -> corridor Z mapping. Each era gets a minimum visual length so short, dense eras
// (AD 31-100, AD 1798-1844) stay spacious, while the long medieval era stays the longest walk. Order is exact.
export const ERAS = [
  { id: 'era1', n: 'I', y0: 31, y1: 100, len: 22, church: 'ephesus', centerpiece: 'white',
    name: 'Ephesus & the First Seal', era: 'Era I · AD 31–100 · Revelation 2:1–7 · 6:1–2', date: 'AD 31 – 100 · Ephesus · White Horse',
    refs: 'Revelation 2:1–7 · 6:1–2 · Acts 19:10 · Daniel 9:26–27',
    verse: '“And I saw, and behold a white horse: and he that sat on him had a bow; and a crown was given unto him: and he went forth conquering, and to conquer.”',
    note: 'The first church and the first seal open together. Ephesus is told “thou hast left thy first love,” yet it tried “them which say they are apostles, and are not.” The rider on the white horse carries a bow and a victor’s crown (stephanos) and goes forth “conquering, and to conquer.”',
    hist: 'Acts 19:10 records that in Ephesus “all they which dwelt in Asia heard the word of the Lord Jesus.” Tacitus writes of a “vast multitude” (multitudo ingens) condemned in Rome under Nero in AD 64 (Annals 15.44). Pliny the Younger, writing about AD 112, reports the new faith reaching “many of every age, every rank, and also of both sexes … not only the cities, but also the villages and the countryside” (Letters 10.96).',
    daniel: 'Daniel 9:26–27: the Messiah is “cut off” in the midst of the seventieth week, in AD 31. The corridor begins at the cross.' },
  { id: 'era2', n: 'II', y0: 100, y1: 313, len: 27, church: 'smyrna', centerpiece: 'red',
    name: 'Smyrna & the Second Seal', era: 'Era II · AD 100–313 · Revelation 2:8–11 · 6:3–4', date: 'AD 100 – 313 · Smyrna · Red Horse',
    refs: 'Revelation 2:8–11 · 6:3–4',
    verse: '“And there went out another horse that was red: and power was given to him that sat thereon to take peace from the earth, and that they should kill one another: and there was given unto him a great sword.”',
    note: 'Smyrna hears “fear none of those things which thou shalt suffer … be thou faithful unto death, and I will give thee a crown of life.” The second seal takes peace from the earth.',
    hist: 'Pliny’s correspondence with Trajan (Letters 10.96–97, about AD 112) set an early imperial procedure for accusations. Eusebius recounts the persecutions under Decius, Valerian and Diocletian (Ecclesiastical History 6–8). In AD 313 Constantine and Licinius issued the rescript known as the Edict of Milan, granting liberty of worship (Lactantius, On the Deaths of the Persecutors 48; Eusebius, Ecclesiastical History 10.5).',
    daniel: 'Daniel 3: the three Hebrews, faithful even unto death. Daniel 7:21, 25: the horn “made war with the saints.”' },
  { id: 'era3', n: 'III', y0: 313, y1: 538, len: 27, church: 'pergamum', centerpiece: 'black',
    name: 'Pergamum, the Third Seal & Trumpets I–IV', era: 'Era III · AD 313–538 · Revelation 2:12–17 · 6:5–6 · 8:7–12', date: 'AD 313 – 538 · Pergamum · Black Horse · Trumpets I–IV',
    refs: 'Revelation 2:12–17 · 6:5–6 · 8:7–12',
    verse: '“And I beheld, and lo a black horse; and he that sat on him had a pair of balances in his hand.”',
    note: 'Pergamum dwells “where Satan’s seat is.” The third seal shows balances weighing grain: “A measure of wheat for a penny.” As the western empire breaks apart (AD 395–476), the first four trumpets sound.',
    hist: 'After Constantine, imperial patronage reshaped the church: the Council of Nicaea met in AD 325. The western empire fractured in the 5th century: Alaric’s Goths sacked Rome in AD 410, the Vandals under Gaiseric took Carthage in 439 and Rome in 455, Attila’s Huns invaded Gaul and Italy in 451–452, and Odoacer deposed Romulus Augustulus in AD 476.',
    daniel: 'Daniel 2 and 7: the fourth kingdom is divided — iron mixed with clay, and ten horns.' },
  { id: 'era4', n: 'IV', y0: 538, y1: 1517, len: 48, church: 'thyatira', centerpiece: 'pale',
    name: 'Thyatira, the Fourth Seal & the 1,260 Years', era: 'Era IV · AD 538–1517 · Revelation 2:18–29 · 6:7–8 · 9 · 12–13', date: 'AD 538 – 1517 · Thyatira · Pale Horse · Trumpets V–VI',
    refs: 'Revelation 2:18–29 · 6:7–8 · 9:1–19 · 12:6, 14 · 13:5 · Daniel 7:25',
    verse: '“And I looked, and behold a pale horse: and his name that sat on him was Death, and Hell followed with him.”',
    note: 'Thyatira is rebuked for “that woman Jezebel,” yet commended because “the last to be more than the first.” The long era opens in AD 538, where the 1,260 years begin, and holds the fifth and sixth trumpets.',
    hist: 'Procopius describes the siege of Rome in 537–538, when the Ostrogoths withdrew (History of the Wars 5–6). The Hijra, Muhammad’s journey from Mecca to Medina, is dated AD 622. The Ottoman dynasty is traditionally dated from 1299; in 1449 Constantine XI became the last Byzantine emperor.',
    daniel: 'Daniel 7:25: “they shall be given into his hand until a time and times and the dividing of time.” Daniel 12:7 repeats the oath.' },
  { id: 'era5', n: 'V', y0: 1517, y1: 1798, len: 28, church: 'sardis', centerpiece: 'altar',
    name: 'Sardis, the Fifth Seal & the Sixth Seal', era: 'Era V · AD 1517–1798 · Revelation 3:1–6 · 6:9–17', date: 'AD 1517 – 1798 · Sardis · Fifth & Sixth Seals',
    refs: 'Revelation 3:1–6 · 6:9–11 · 6:12–17 · 13:5',
    verse: '“And I beheld when he had opened the sixth seal, and, lo, there was a great earthquake; and the sun became black as sackcloth of hair, and the moon became as blood.”',
    note: 'Sardis “hast a name that thou livest, and art dead.” Under the fifth seal the souls under the altar cry “How long, O Lord?” The sixth seal opens with signs in earth, sun and moon. The 1,260 years close in 1798.',
    hist: 'Martin Luther’s Ninety-five Theses were circulated in 1517. The Lisbon earthquake of November 1, 1755 was felt across Europe and North Africa. On May 19, 1780 the sky darkened over New England, remembered as the Dark Day. In February 1798 the French general Berthier took Pope Pius VI prisoner in Rome.',
    daniel: 'Daniel 7:25–26: the time ends, and “the judgment shall sit.”' },
  { id: 'era6', n: 'VI', y0: 1798, y1: 1844, len: 20, church: 'philadelphia', centerpiece: 'sanctuary',
    name: 'Philadelphia, the Sixth Seal & the Sanctuary', era: 'Era VI · AD 1798–1844 · Revelation 3:7–13 · 6:12–17 · 9:15 · 11:19', date: 'AD 1798 – 1844 · Philadelphia · Sixth & Seventh Trumpets',
    refs: 'Revelation 3:7–13 · 6:13 · 9:15 · 11:15, 19 · Daniel 8:14',
    verse: '“And the temple of God was opened in heaven, and there was seen in his temple the ark of his testament.”',
    note: 'Philadelphia is given “an open door, and no man can shut it.” The sixth seal continues: “the stars of heaven fell unto the earth.” The sixth trumpet ends, the seventh sounds, and the sanctuary is cleansed.',
    hist: 'The Leonid meteor storm of November 12–13, 1833 was widely reported across North America (Denison Olmsted, American Journal of Science, 1833–34). The Ottoman appeal to the European powers was settled by the London Convention of July 15, 1840. The 2,300 days of Daniel 8:14, counted from 457 BC, reach 1844.',
    daniel: 'Daniel 8:14: “Unto two thousand and three hundred days; then shall the sanctuary be cleansed.” Daniel 7:9–10: “the judgment was set, and the books were opened.”',
    ring: true },
  { id: 'era7', n: 'VII', y0: 1844, y1: 2000, len: 24, church: 'laodicea', centerpiece: 'jerusalem',
    name: 'Laodicea, the Seventh Seal & the New Jerusalem', era: 'Era VII · AD 1844 → the End · Revelation 3:14–22 · 8:1 · 21–22', date: 'AD 1844 → the End · Laodicea · Seventh Seal',
    refs: 'Revelation 3:14–22 · 8:1 · 21:2 · 21:10–21 · 22:1–5',
    verse: '“And I John saw the holy city, new Jerusalem, coming down from God out of heaven, prepared as a bride adorned for her husband.”',
    note: 'Laodicea hears “be zealous therefore, and repent.” “Behold, I stand at the door, and knock.” The seventh seal brings “silence in heaven about the space of half an hour.” The corridor ends at the holy city, whose twelve gates face every side.',
    hist: 'John writes from Patmos, “for the word of God, and for the testimony of Jesus Christ” (Revelation 1:9). Pliny the Elder names Patmos among the islands of the Sporades (Natural History 4.23).',
    daniel: 'Daniel 2:44–45: the stone cut without hands becomes a great mountain — “the God of heaven set up a kingdom, which shall never be destroyed.”', last: true },
];

// year -> Z (piecewise linear, strictly decreasing: later years are always further down the corridor)
const Z0 = 0;
(() => { let z = Z0; for (const e of ERAS) { e.z0 = z; z -= e.len; e.z1 = z; e.z = (e.z0 + e.z1) / 2; } })();
export const Z_START = ERAS[0].z0, Z_END = ERAS[ERAS.length - 1].z1;
export function yearToZ(y) {
  if (y <= ERAS[0].y0) return ERAS[0].z0;
  for (const e of ERAS) if (y <= e.y1) return e.z0 + (e.z1 - e.z0) * (y - e.y0) / (e.y1 - e.y0);
  return Z_END;
}
// rev24: BC timeline extension behind AD 31 (z > 0) and the New Jerusalem final leg beyond Era VII.
// Chronological order runs from 605 BC (far back, +z) down the corridor to the New Jerusalem (far end, -z).
// BC positions: linear in years from z = 0 at AD 31 (no year 0) to z = 112 at 605 BC.
const bcZ = ybc => +(112 * (ybc + 30) / 635).toFixed(2);
export const BC_STOPS = [
  { id: 'bc-statue', kind: 'bc', bc: true, model: 'statue', yearBC: 605, x: 0, n: 'BC', short: '605 BC',
    name: 'Babylon · The Great Image', era: 'Daniel 2 · 605 BC · Babylon', date: '605 BC · Nebuchadnezzar’s dream · Daniel 2',
    refs: 'Daniel 2:1, 31–45 · Daniel 1:1 · Jeremiah 25:1',
    verse: '“Thou, O king, sawest, and behold a great image. This great image, whose brightness was excellent, stood before thee; and the form thereof was terrible.”',
    note: 'In the second year of his reign Nebuchadnezzar dreamed of a great image: a head of gold, breast and arms of silver, belly and thighs of brass, legs of iron, and feet of iron mixed with clay. A stone cut without hands struck the feet and became a great mountain that filled the whole earth. Daniel told the king, “Thou art this head of gold,” and after him would arise other kingdoms, until “the God of heaven set up a kingdom, which shall never be destroyed.”',
    hist: 'The Babylonian Chronicle records that Nebuchadnezzar, as crown prince, defeated the Egyptian army at Carchemish in 605 BC; that same year his father Nabopolassar died and Nebuchadnezzar took the throne of Babylon (Chronicle 5, the Fall of Nineveh Chronicle). Jeremiah 25:1 dates “the fourth year of Jehoiakim” as “the first year of Nebuchadrezzar.”',
    daniel: 'Daniel 2:38: “Thou art this head of gold.” The four metals of the image run parallel to the four beasts of Daniel 7.' },
  { id: 'bc-lion', kind: 'bc', bc: true, model: 'lion', yearBC: 605, x: -6.9, n: 'BC', short: 'Lion · Babylon',
    name: 'The Lion · Babylon', era: 'Daniel 7 · First beast · Babylon', date: 'Babylon · c. 605 BC · Daniel 7:4',
    refs: 'Daniel 7:3–4, 17 · Daniel 2:37–38',
    verse: '“The first was like a lion, and had eagle’s wings: I beheld till the wings thereof were plucked, and it was lifted up from the earth, and made stand upon the feet as a man, and a man’s heart was given to it.”',
    note: 'Daniel saw four great beasts come up from the sea, “diverse one from another.” The first, like a lion with eagle’s wings, matches the head of gold: Babylon, whose kings are pictured elsewhere with lion and eagle imagery (Jeremiah 4:7; Ezekiel 17:3).',
    hist: 'Winged lions and composite lion-eagle figures guarded Assyrian and Babylonian palace gateways; colossal examples from Nimrud and Khorsabad are in the British Museum and the Louvre. Jeremiah calls Babylon’s invader “the lion … come up from his thicket” (Jeremiah 4:7).',
    daniel: 'Daniel 2:38 and Daniel 7:4 describe the same first kingdom, Babylon.' },
  { id: 'bc-bear', kind: 'bc', bc: true, model: 'bear', yearBC: 539, x: 6.9, n: 'BC', short: 'Bear · Medo-Persia',
    name: 'The Bear · Medo-Persia', era: 'Daniel 7 · Second beast · Medo-Persia', date: 'Medo-Persia · 539 BC · Daniel 7:5',
    refs: 'Daniel 7:5 · Daniel 5:28, 30–31 · Daniel 8:3–4, 20',
    verse: '“And behold another beast, a second, like to a bear, and it raised up itself on one side, and it had three ribs in the mouth of it between the teeth of it: and they said thus unto it, Arise, devour much flesh.”',
    note: 'The bear raised up on one side fits the ram of Daniel 8, whose two horns are “the kings of Media and Persia,” the higher horn coming up last (Daniel 8:3, 20).',
    hist: 'The Nabonidus Chronicle records that in October 539 BC the army of Cyrus entered Babylon “without battle,” and that Gobryas, governor of Gutium, and the troops of Cyrus entered the city. Daniel 5:30–31 records that Belshazzar was slain that night and Darius the Median took the kingdom.',
    daniel: 'Daniel 8:20: “The ram which thou sawest having two horns are the kings of Media and Persia.”' },
  { id: 'bc-stele', kind: 'bc', bc: true, model: 'stele', yearBC: 457, x: 0, n: 'BC', short: '457 BC · Decree',
    name: 'The Decree of Artaxerxes · 457 BC', era: '457 BC · Artaxerxes I · Ezra 7', date: '457 BC · Seventh year of Artaxerxes I · Ezra 7:7–8',
    refs: 'Ezra 7:7–8, 11–26 · Daniel 9:25 · Daniel 8:14',
    verse: '“Artaxerxes, king of kings, unto Ezra the priest, a scribe of the law of the God of heaven, perfect peace, and at such a time.”',
    note: 'In the seventh year of Artaxerxes, Ezra went up from Babylon with a royal letter authorizing him to appoint magistrates and judges and to teach the law (Ezra 7:7, 11–26). Daniel 9:25 counts “from the going forth of the commandment to restore and to build Jerusalem unto the Messiah the Prince” seven weeks and sixty-two weeks — 69 weeks of years, reaching AD 27. The 2,300 evenings and mornings of Daniel 8:14, counted from the same starting point, reach AD 1844.',
    hist: 'Artaxerxes I (Artaxerxes Longimanus) reigned from 465 to 424 BC (Ptolemy’s Canon; Thucydides 1.137). His seventh year, counted from the spring new year, is 458/457 BC. Ezra 7:8 records that Ezra arrived in Jerusalem “in the fifth month” of that seventh year.',
    daniel: 'Daniel 9:25: “Know therefore and understand, that from the going forth of the commandment to restore and to build Jerusalem unto the Messiah the Prince shall be seven weeks, and threescore and two weeks.”' },
  { id: 'bc-leopard', kind: 'bc', bc: true, model: 'leopard', yearBC: 331, x: -6.9, n: 'BC', short: 'Leopard · Greece',
    name: 'The Leopard · Greece', era: 'Daniel 7 · Third beast · Greece', date: 'Greece · 331 BC · Daniel 7:6',
    refs: 'Daniel 7:6 · Daniel 8:5–8, 21–22 · Daniel 2:39',
    verse: '“After this I beheld, and lo another, like a leopard, which had upon the back of it four wings of a fowl; the beast had also four heads; and dominion was given to it.”',
    note: 'The leopard with four wings and four heads matches the he-goat of Daniel 8, whose great horn was broken and replaced by four notable horns “toward the four winds of heaven” (Daniel 8:8, 21–22).',
    hist: 'Arrian records that Alexander defeated Darius III at Gaugamela in 331 BC (Anabasis 3.8–15). After Alexander’s death his empire was divided among his generals, and by 301 BC four kingdoms stood: Cassander, Lysimachus, Seleucus and Ptolemy (Diodorus Siculus 18–21).',
    daniel: 'Daniel 8:21: “The rough goat is the king of Grecia: and the great horn that is between his eyes is the first king.”' },
  { id: 'bc-beast4', kind: 'bc', bc: true, model: 'beast4', yearBC: 168, x: 6.9, n: 'BC', short: 'Fourth Beast · Rome',
    name: 'The Fourth Beast · Rome', era: 'Daniel 7 · Fourth beast · Rome', date: 'Rome · from 168 BC · Daniel 7:7',
    refs: 'Daniel 7:7, 19, 23 · Daniel 2:40 · Daniel 8:9',
    verse: '“After this I saw in the night visions, and behold a fourth beast, dreadful and terrible, and strong exceedingly; and it had great iron teeth: it devoured and brake in pieces, and stamped the residue with the feet of it.”',
    note: 'The fourth beast, with iron teeth, matches the legs of iron of Daniel 2: “the fourth kingdom shall be strong as iron: forasmuch as iron breaketh in pieces and subdueth all things.”',
    hist: 'In 168 BC the Roman envoy Gaius Popillius Laenas drew a circle in the sand around the Seleucid king Antiochus IV at Eleusis near Alexandria and demanded an answer before he stepped out; Antiochus withdrew from Egypt (Polybius 29.27; Livy 45.12). In 63 BC Pompey took Jerusalem (Josephus, Antiquities 14.4).',
    daniel: 'Daniel 2:40: “And the fourth kingdom shall be strong as iron.”' },
];
for (const b of BC_STOPS) b.z = bcZ(b.yearBC);
BC_STOPS.find(b => b.id === 'bc-lion').z = 101; // lion of Babylon stands just before the 605 BC statue, clear of its plinth and readable as its own stop
export const NJ_STOP = { id: 'nj', kind: 'nj', nj: true, z: -226, n: '✦', short: 'New Jerusalem', centerpiece: 'jerusalem',
  name: 'The New Jerusalem', era: 'The Final Leg · The New Jerusalem · Revelation 21–22', date: 'The End · The holy city · Revelation 21:2',
  refs: 'Revelation 21:1–27 · 22:1–5',
  verse: '“And I John saw the holy city, new Jerusalem, coming down from God out of heaven, prepared as a bride adorned for her husband.”',
  note: 'Beyond the seventh church the corridor ends at the holy city. It has “a wall great and high, and had twelve gates,” three on each side, and “the city lieth foursquare.” “The city had no need of the sun … for the glory of God did lighten it.” A pure river of water of life flows “from the throne of God and of the Lamb,” and on either side is the tree of life. “And there shall be no more curse … and they shall reign for ever and ever.”',
  hist: 'Ezekiel’s closing vision ends with a city whose name is “The LORD is there” (Ezekiel 48:35). Isaiah writes of a new heavens and a new earth in which Jerusalem is created “a rejoicing, and her people a joy” (Isaiah 65:17–18).',
  daniel: 'Daniel 2:44: “The God of heaven set up a kingdom, which shall never be destroyed … and it shall stand for ever.”' };
export const STATIONS = [...BC_STOPS, ...ERAS, NJ_STOP];
export const ERA_OFFSET = BC_STOPS.length; // index of Era I in STATIONS
export const ERA_I_INDEX = ERA_OFFSET;
// corridor floor extents (scene.js / camera.js): BC end behind the statue, far end beyond the New Jerusalem
export const Z_BACK = 140, Z_FAR_END = NJ_STOP.z - 26;

// engraved year markers along the floor (x: lateral offset; track: 'rev' | 'daniel')
export const YEAR_MARKS = [
  { year: 31, era: 0, label: 'AD 31', sub: 'The Cross · Daniel 9:26–27', major: true },
  { year: 100, era: 0, label: 'AD 100', sub: 'End of the apostolic age', major: true, atEnd: true },
  { year: 313, era: 1, label: 'AD 313', sub: 'Edict of Milan', major: true, atEnd: true },
  { year: 395, era: 2, label: 'AD 395', sub: 'Empire divided at Theodosius’ death', minor: true },
  { year: 410, era: 2, label: 'Trumpet I · AD 410', sub: 'Alaric and the Goths sack Rome', x: -6.6 },
  { year: 439, era: 2, label: 'Trumpet II · AD 439', sub: 'Gaiseric and the Vandals take Carthage', x: 6.6 },
  { year: 452, era: 2, label: 'Trumpet III · AD 452', sub: 'Attila and the Huns', x: -6.6 },
  { year: 476, era: 2, label: 'Trumpet IV · AD 476', sub: 'Odoacer · fall of Western Rome', x: 6.6 },
  { year: 538, era: 3, label: 'AD 538', sub: '1,260 years begin · Daniel 7:25 · Revelation 12–13', major: true },
  { year: 622, era: 3, label: 'AD 622', sub: 'Fifth Trumpet · the Hegira', x: 6.6 },
  { year: 1299, era: 3, label: 'AD 1299 – 1449', sub: 'Fifth Trumpet · 150 years', x: -6.6, spanTo: 1449 },
  { year: 1449, era: 3, label: 'AD 1449', sub: 'Sixth Trumpet begins', x: 6.6 },
  { year: 1755, era: 4, label: 'Nov 1, 1755', sub: 'Lisbon earthquake · Sixth Seal', x: -6.6 },
  { year: 1780, era: 4, label: 'May 19, 1780', sub: 'The Dark Day · Sixth Seal', x: 6.6 },
  { year: 1798, era: 4, label: 'AD 1798', sub: '1,260 years end · Daniel 7:25 · Revelation 13:5', major: true, atEnd: true },
  { year: 1833, era: 5, label: 'Nov 13, 1833', sub: 'Leonid meteor storm · “the stars … fell”', x: -6.6 },
  { year: 1840, era: 5, label: 'August 11, 1840', sub: 'Sixth Trumpet concludes', x: 6.6 },
  { year: 1844, era: 5, label: 'AD 1844', sub: 'Seventh Trumpet · Sanctuary cleansed · Daniel 8:14', major: true, atEnd: true },
  { year: 2000, era: 6, label: 'The End', sub: 'Time not revealed · New Jerusalem', major: true, atEnd: true },
];

// Daniel track markers, placed at the same year mapping as the Revelation floor (so both tracks align)
export const DANIEL_STOPS = [
  { year: 31, pre: 7, label: '605 BC · Babylon', refs: 'Daniel 1:1' },
  { year: 31, pre: 3.5, label: '539 BC · Babylon falls', refs: 'Daniel 5' },
  { year: 31, label: '457 BC → AD 34 · Seventy weeks', refs: 'Daniel 9:24–27' },
  { year: 538, label: 'AD 538 → 1798 · 1,260 years', refs: 'Daniel 7:25' },
  { year: 1798, label: 'AD 1798 · end of the 1,260 years', refs: 'Daniel 7:25' },
  { year: 1844, label: 'AD 1844 · Sanctuary cleansed', refs: 'Daniel 8:14' },
  { year: 2000, label: 'The Stone · God’s kingdom', refs: 'Daniel 2:44' },
];

export const CHURCHES = [
  { id: 'ephesus', name: 'Ephesus', date: 'Revelation 2:1–7', refs: 'Revelation 2:1–7 · Acts 19',
    verse: '“Nevertheless I have somewhat against thee, because thou hast left thy first love.”',
    note: 'A harbour city and keeper of the temple of Artemis, one of the seven wonders of the ancient world. “Thou hast tried them which say they are apostles, and are not … and hast not fainted.”',
    hist: 'Pliny the Elder calls Ephesus “the other luminary of Asia” (Natural History 5.31). Paul taught there “for the space of two years” (Acts 19:10).',
    daniel: 'The letters are written under Rome, the fourth kingdom of Daniel 2 and Daniel 7.' },
  { id: 'smyrna', name: 'Smyrna', date: 'Revelation 2:8–11', refs: 'Revelation 2:8–11',
    verse: '“Fear none of those things which thou shalt suffer … be thou faithful unto death, and I will give thee a crown of life.”',
    note: '“I know thy works, and tribulation, and poverty, (but thou art rich).”',
    hist: 'Strabo describes Smyrna rebuilt with straight, paved streets after its earlier ruin (Geography 14.1.37). Polycarp, bishop of Smyrna, was martyred there in the 2nd century (Martyrdom of Polycarp).',
    daniel: 'Daniel 3: the three Hebrews, faithful even unto death in Babylon.' },
  { id: 'pergamum', name: 'Pergamum', date: 'Revelation 2:12–17', refs: 'Revelation 2:12–17',
    verse: '“I know thy works, and where thou dwellest, even where Satan’s seat is.”',
    note: '“And thou holdest fast my name, and hast not denied my faith, even in those days wherein Antipas was my faithful martyr.”',
    hist: 'Pergamum was the seat of the Attalid kings; Attalus III bequeathed his kingdom to Rome in 133 BC (Strabo, Geography 13.4). Pliny calls it “by far the most famous city in Asia” (Natural History 5.33).',
    daniel: 'Daniel 7: the kingdoms that rule, one after another, over God’s people.' },
  { id: 'thyatira', name: 'Thyatira', date: 'Revelation 2:18–29', refs: 'Revelation 2:18–29 · Acts 16:14',
    verse: '“I know thy works, and charity, and service, and faith, and thy patience, and thy works; and the last to be more than the first.”',
    note: 'The letter rebukes the teaching of “that woman Jezebel,” and promises “the morning star” to him that overcomes.',
    hist: 'Lydia, “a seller of purple, of the city of Thyatira,” heard Paul at Philippi (Acts 16:14). Inscriptions from Thyatira record its many trade guilds.',
    daniel: 'Daniel 5: the purple robe offered to the one who could read the writing on the wall.' },
  { id: 'sardis', name: 'Sardis', date: 'Revelation 3:1–6', refs: 'Revelation 3:1–6',
    verse: '“Thou hast a name that thou livest, and art dead.”',
    note: '“Be watchful, and strengthen the things which remain, that are ready to die.”',
    hist: 'Sardis was the capital of the Lydian king Croesus; Cyrus of Persia took it about 547 BC (Herodotus, Histories 1.84).',
    daniel: 'Daniel 5: Belshazzar’s feast on the night Babylon fell. Daniel 8:2: Daniel’s vision by the river Ulai.' },
  { id: 'philadelphia', name: 'Philadelphia', date: 'Revelation 3:7–13', refs: 'Revelation 3:7–13',
    verse: '“I have set before thee an open door, and no man can shut it: for thou hast a little strength, and hast kept my word.”',
    note: '“Him that overcometh will I make a pillar in the temple of my God.”',
    hist: 'Philadelphia was founded by Attalus II Philadelphus of Pergamum in the 2nd century BC and was badly damaged by the earthquake of AD 17 (Strabo, Geography 13.4.10).',
    daniel: 'Daniel 7:14: the Son of man’s dominion, “which shall not pass away.”' },
  { id: 'laodicea', name: 'Laodicea', date: 'Revelation 3:14–22', refs: 'Revelation 3:14–22 · Colossians 4:13–16',
    verse: '“Because thou sayest, I am rich, and increased with goods, and have need of nothing; and knowest not that thou art wretched, and miserable, and poor, and blind, and naked.”',
    note: '“So then because thou art lukewarm … I will spue thee out of my mouth.” “Behold, I stand at the door, and knock.”',
    hist: 'Strabo notes that Laodicea grew great and rich from its flocks and fine black wool (Geography 12.8.16). Nearby Hierapolis was known for its hot springs, and Colossae lay on the same road (Colossians 4:13).',
    daniel: 'Daniel 4: Nebuchadnezzar’s pride, “Is not this great Babylon, that I have built?”' },
];

export const RING = [
  { id: 'baptism', name: 'Baptism', date: 'Autumn AD 27', refs: 'Matthew 3:13–17 · Daniel 9:25', text: 'Jesus is baptized by John in the Jordan, “and lo the heavens were opened unto him.” Daniel 9:25 counts “unto the Messiah the Prince” sixty-nine weeks of years from the decree to restore Jerusalem.' },
  { id: 'ministry', name: 'Ministry', date: 'AD 27 – 31', refs: 'John 2:19–21 · Daniel 9:27', text: '“Destroy this temple, and in three days I will raise it up … he spake of the temple of his body.”' },
  { id: 'passover', name: 'Passover · The Cross', date: 'Spring AD 31 (Julian)', refs: 'John 19:14 · 1 Corinthians 5:7 · Daniel 9:26–27', text: '“Christ our passover is sacrificed for us.” “He shall cause the sacrifice and the oblation to cease” in the midst of the week.' },
  { id: 'firstfruits', name: 'Firstfruits · Resurrection', date: 'AD 31', refs: '1 Corinthians 15:20 · Revelation 1:5', text: '“Now is Christ risen from the dead, and become the firstfruits of them that slept.” Jesus Christ, “the first begotten of the dead.”' },
  { id: 'ascension', name: 'Ascension', date: 'AD 31', refs: 'Acts 1:9 · Hebrews 8:1–2', text: 'A high priest “who is set on the right hand of the throne of the Majesty in the heavens; a minister of the sanctuary, and of the true tabernacle.”' },
  { id: 'pentecost', name: 'Pentecost', date: 'AD 31', refs: 'Acts 2:1–4 · Leviticus 23:15–17', text: '“When the day of Pentecost was fully come … they were all filled with the Holy Ghost.”' },
  { id: 'daily', name: 'Daily Ministry', date: 'AD 31 →', refs: 'Revelation 8:3–4 · Hebrews 9:24', text: '“Another angel came and stood at the altar, having a golden censer … with the prayers of all saints upon the golden altar which was before the throne.”' },
  { id: 'atonement', name: 'Day of Atonement · Judgment', date: 'AD 1844 →', refs: 'Leviticus 16 · Daniel 7:9–10 · 8:14', text: '“The judgment was set, and the books were opened.” “Unto two thousand and three hundred days; then shall the sanctuary be cleansed.”' },
  { id: 'tabernacles', name: 'Tabernacles', date: 'The end', refs: 'Leviticus 23:34 · Revelation 21:3', text: '“Behold, the tabernacle of God is with men, and he will dwell with them.”' },
];
