# STAND – Basis für neue Chats (18.11.2026, 23:00)

Diese Datei ist der aktuelle Stand. Ein neuer Chat liest zuerst diese Datei (und CLAUDE.md, rekorde/WEITERMACHEN.md ist veraltet) und arbeitet danach weiter.
Sprache mit Loris: **Deutsch (Schweiz, «ss» statt «ß»), einfach und kurz**. Er schreibt oft per Sprache mit Tippfehlern.

## 1. Kanäle und Ziel
Ziel: beide Kanäle wachsen lassen, Play Button holen, monetarisieren.

| Kanal | Inhalt | Metricool blogId | Regeln |
|---|---|---|---|
| **Motojumper** | Lern-Geschichten für Kleinkinder | `8045262` | siehe `CLAUDE.md` (2 Videos/Tag 17:00 + 21:00, madeForKids **true**, Figuren Sunny/Momo/Juju/…) |
| **Wissenskanal** (englisch, YouTube UC7joBao8qrnJtz93Bwe1lKg) | Wissens-Shorts, **ab Dezember Weltrekorde** | `8066320` | madeForKids false, category SCIENCE_TECHNOLOGY, isAiGeneratedContent false (animiert) |

Zeitzone `Europe/Zurich`. Name, Beschreibung und Banner vom Wissenskanal hat Loris selbst angepasst – dort nichts ändern.

## 2. Was gerade eingeplant ist (Wissenskanal)
- 6 Videos pro Tag (12, 14, 16, 18, 20, 22 Uhr) bis **30.11.**, alle mit neuem Einstieg (Repo `fakten/v2/`).
- Zusätzlich am 18.11. um 19:00 das 3D-Tiefsee-Video (`fakten/3d/fakten_tiefsee3d.mp4`).
- **Ab 1.12.: nur noch Weltrekorde.** Erinnerung am 27.11. 10:00 (geplante Aufgabe), den Plan Loris vorzulegen – vorher nichts posten und keine Credits ausgeben.

## 3. Weltrekorde ab 1.12. (2 pro Tag: 12:00 und 19:00)
Eingeplant (Metricool 8066320):
Auf Wunsch von Loris (19.11.) vorgezogen, jeweils 19:00 zusätzlich zum bisherigen Plan:
- 19.11. 19:00 ThrustSSC (`rekorde/3d/rekord_thrust_3d.mp4`)
- 20.11. 19:00 Airbus A380 (`rekorde/3d/rekord_a380_3d.mp4`)
- 21.11. 19:00 Burj Khalifa (`rekorde/3d/rekord_burj_3d.mp4`)
- 22.11. 19:00 BelAZ 75710 (`rekorde/3d/rekord_belaz_3d.mp4`, Quellen `rekorde/belaz3d.py`, `belaz_schnitt.py`)
- 23.11. 19:00 Fahrer-Geschichte «How Do You Stop an 800-Tonne Truck?» (`rekorde/3d/rekord_fahrer_3d.mp4`, neuer Stil mit Person + Aufgabe)
- 22.11.: Loris: «nur noch so» (3D, eine Person, ein Job) und **nur 2 Posts pro Tag** (13:00 + 19:00). Alle 46 alten 2D-Fakten-Posts (22.–30.11.) auf Entwurf gesetzt (nicht geloescht).
- Eingeplant: 22.11. 19:00 BelAZ, 23.11. 13:00 Fensterputzer (c26a91e), 23.11. 19:00 BelAZ-Fahrer, 24.11. 13:00 Tankwart (15865d2), 24.11. 19:00 Stratosphaeren-Sprung (fa591f7). Ab 25.11. leer -> neue 3D-Videos noetig (Render ca. 5-6 h pro Video).
- Naechste Ideen: Atem anhalten (Vitomir Maričić 29:03), Kami Rita Sherpa (Everest 32x).
Neue 3D-Rekord-Videos (ca. 2–3 h pro Video) immer zuerst Loris zeigen.
Die 2D-Weltrekord-Videos werden **nicht** mehr verwendet (Loris will nur noch 3D).

## 4. Feste Wünsche von Loris (immer einhalten)
- **Stimme: ab jetzt immer Frauenstimme «Hope – upbeat and clear»** (ElevenLabs voice_id `tnSpp4vdxKPjI9w0GnoV`, Modell `eleven_v4`). Alte Männerstimme «Ethan» (`uB5dGadiIOtRLnqbQl9M`) nicht mehr verwenden.
- **Format Weltrekorde: nur noch 3D (Blender) wie ThrustSSC/A380/Burj**, Zahlenkarte oben, Untertitel (aktives Wort gelb).
- **Daten aus Guinness World Records** (guinnessworldrecords.com) nehmen.
- **Musik: spannend aber leise** (`ton_spannung` in `rk_basis.py`: Bass-Puls, Ticken, Spannungsbogen vor Schnitten, Ducking unter der Stimme).
- Logos/Markennamen nicht nachbauen (Markenrecht), sonst Form/Farben/Bemalung 1:1.
- **Loop:** letzter Satz führt in den ersten (z. B. «…still measures» → «Almost eighty meters.»), letztes Bild = erstes Bild.
- **Objekte 1:1 erkennbar:** Was im Text vorkommt (Eiffelturm, G-Klasse, Dinosaurier …), muss im Bild sofort erkennbar und massstabsgetreu sein – auch wenn es länger dauert. Vor dem Rendern Standbilder prüfen.
- Nichts darf nach KI-Massenware aussehen. Spannend: immer Bewegung, Kamerafahrten.
- Alle Zahlen vorher im Internet prüfen.
- Vor dem Posten Loris das Video zeigen, ausser er sagt ausdrücklich «poste».
- Nichts löschen ohne Rückfrage, keine Käufe ohne Zustimmung, Passwörter gibt nur Loris ein.

## 5. Beschreibung / Titel (Recherche 18.11.)
- Titel kurz und sauber, max. ~60 Zeichen, ein Emoji.
- 3–5 Hashtags **in die Beschreibung** (die ersten 3 erscheinen über dem Titel).
- Beschreibung: 1. Satz mit Stichwort + Neugier, dann Frage an Zuschauer, dann Hashtags.
- Erster Kommentar mit Frage (Metricool `firstCommentText`).
- «Ähnliches Video»-Link geht nur in YouTube Studio am PC (nicht per Metricool) → Loris setzt ihn selbst, z. B. Burj ↔ Tiefsee.

## 6. Technik
- Repo `lgisler0/Motojumpervideos`, Branch `main`, ein Video pro Commit, Dateien < 100 MB.
- Metricool-Video-Link mit Commit-Hash: `https://raw.githubusercontent.com/lgisler0/Motojumpervideos/<commit>/<pfad>`.
- `updateScheduledPost` braucht id + uuid + vollen Inhalt (id ändert sich danach). `getScheduledPosts` nur in 2–3-Tages-Stücken abfragen.
- 3D: `rekorde/burj3d_v2.py`, `rekorde/a380_3d.py` (Blender als Python-Modul `bpy`, Cycles CPU, halbe Grösse, 15 fps) → Schnitt `burj3d_schnitt.py` / `a380_schnitt.py` (minterpolate auf 60 fps, Overlays aus `rk_basis.py`). Rendern dauert ca. 1–2 h pro Video.
- 2D-Engine: `rekorde/rk_basis.py`, `rk_szenen.py`, `rk_szenen2.py`. Stimmen + Wortzeiten: `rekorde/stimme/` (`worte.json`, mit faster-whisper `base.en`).
- 3D-Grundvideos ohne Ton/Schrift zum Neuvertonen: `rekorde/3d/burj3d_basis.mp4`, `rekorde/3d/a380_basis.mp4`.
- Wissens-Vorlagen (alt): `fakten/fakten_studio.py`, `fakten_daten.py`, `plan.json`.
- ElevenLabs-Abo «Creator» (131'000 Credits/Monat). Higgsfield: nur lesen per Connector, Erzeugen nur per Browser; Plus-Abo 1'200 Credits/Monat.
- Geplante Aufgaben: wöchentlich Kinderkanal (Do), Erinnerung 27.11. 10:00 Weltrekord-Plan.

## 7. Analyse-Stand (17./18.11.)
- Shorts bekommen ca. 200–1'000 Aufrufe; 60–66 % wischen weg, Wiedergabe Ø 0:17 → der Einstieg war das Problem → neuer Einstieg ab 17.11.
- Kinderkanal stagniert (12 Abonnenten). Frage an Loris, ob neue Kinder-Folgen pausieren sollen, ist noch offen.


## Kinderkanal Motojumper: PAUSIERT (19.11., Wunsch Loris)
- Alle 29 geplanten Folgen (20.11.–19.12.) in Metricool auf Entwurf gesetzt (nichts gelöscht, kann wieder aktiviert werden).
- Geplante Aufgaben «Motojumper Wochenfolgen» und «Motojumper: Auswertung nach 10 Videos» ausgeschaltet.
- Fokus nur noch auf Wissenskanal / 3D-Weltrekorde. Tiefsee-3D: 52,5 % bis zum Ende angesehen (älter 2D: ~35–40 %).


## Realistische Menschen (ab 20.11.)
- Modul `rekorde/mensch_mh.py` (Klasse `Arbeiter`): MakeHuman/MPFB2-Basismensch (CC0) mit Skelett, Augen, Haut; Kleidung als Hüllen mit Alpha-Masken (Hemd mit Warnweste, Hose, Handschuhe), Stiefel, Helm, Augenbrauen, Bartschatten.
- Vorher einrichten: `git clone --depth 1 https://github.com/makehumancommunity/mpfb2.git /tmp/mpfb2_test` und
  `git clone --depth 1 --filter=blob:none --sparse https://github.com/makehumancommunity/makehuman.git /tmp/mh && cd /tmp/mh && git sparse-checkout set makehuman/data`.
- Posen über Knochen (`dreh(bone, x,y,z)`), z. B. Arme runter: `upperarm01.L` z=-0.72, `upperarm01.R` z=+0.72.
- Regel von Loris: Figuren und Details in jedem neuen Clip so detailliert wie möglich.

## Neue Richtung (21.11., Loris): spannende Rekorde, die MENSCHEN geschafft haben
- Format bleibt: Person mit Aufgabe (Zack-D-Stil), realistische MPFB-Figur, Hope-Stimme, Loop, Zahlen geprüft (GWR zuerst).
- Echte Rekordhalter werden mit Namen genannt, aber als allgemeine Figur gezeigt (kein Nachbau ihres Gesichts).
- Themen-Ideen (geprüft 21.11.): höchster Fallschirm-Freifall Alan Eustace 41'422 m (2014); längstes Luftanhalten Vitomir Maričić 29:03 (2025, mit Sauerstoff-Vorbereitung); meiste Everest-Besteigungen Kami Rita Sherpa (32., Mai 2026).

## Dauerauftrag (seit 22.11., Loris: «mache einfach in jeder freien Minute am Video»)
Ablauf pro Durchgang (in dieser Sitzung, Arbeitsordner /home/claude/fakten/rekorde):
1. Naechsten menschlichen Rekord waehlen (nicht wiederholen; Liste unten), Fakten pruefen (GWR zuerst).
2. Text im Muster «This man/woman has one job: …» (~30 s), Stimme Hope (ElevenLabs), Wort-Zeiten mit whisper.
3. Neue Szene `<key>3d.py` (MPFB-Mensch aus mensch_mh.py, viele Details, Schnitt alle 1–2 s) + `<key>_schnitt.py`; Standbilder pruefen, dann rendern (Hintergrund mit nohup setsid, Fortsetzen nach Neustart).
4. Komprimieren (<100 MB), committen/pushen, in den naechsten freien Platz 13:00 oder 19:00 (max. 2 pro Tag, mind. 1 Tag im Voraus) bei Metricool 8066320 einplanen.
5. Loris kurz melden, dann naechste Runde mit send_later anstossen.
Erledigte Rekorde: BelAZ, BelAZ-Fahrer, Burj-Fensterputzer, A380-Tankwart, Stratosphaeren-Sprung, Luftanhalten (78b1cfd, eingeplant 25.11. 13:00), Everest Kami Rita (eingeplant 25.11. 19:00), 100 m Usain Bolt (eingeplant 26.11. 13:00), Klippensprung Laso Schaller (eingeplant 26.11. 19:00), Thrust SSC (frueher), Velo-Rekord Denise Mueller-Korenek 296 km/h (eingeplant 27.11. 13:00), Kreuzheben 511 kg Raul Flores (eingeplant 27.11. 19:00), Hochsprung 2,45 m Sotomayor (eingeplant 28.11. 13:00), Weitsprung 8,95 m Mike Powell (eingeplant 28.11. 19:00), Speed-Klettern Emma Hunt 5,99 s (eingeplant 29.11. 13:00), Skiflug Domen Prevc 254,5 m (eingeplant 29.11. 19:00), Groesste Welle Sebastian Steudtner 26,21 m (eingeplant 30.11. 13:00), Highline Angel Falls Lukas Irmler + 5 (eingeplant 30.11. 19:00), Tieftauchen Alexey Molchanov 136 m (eingeplant 1.12. 13:00), Wingsuit Sebastian Alvarez 550 km/h (eingeplant 1.12. 19:00), Flugzeug ziehen Kevin Fast 188,83 t (eingeplant 2.12. 13:00), Treppenlauf Empire State Building Paul Crake 9:33 (ce669ef, eingeplant 2.12. 19:00). Speerwurf Jan Zelezny 98,48 m (eingeplant 3.12. 13:00), Aermelkanal Andreas Waschburger 6:45:25 (eingeplant 3.12. 19:00), Wasserfall im Kajak Tyler Bradt 57,6 m (eingeplant 4.12. 13:00), Speedski Simon Billy 255,5 km/h (eingeplant 4.12. 19:00, erstes Video mit Loop), Hammerwurf Yuriy Sedykh 86,74 m (eingeplant 5.12. 13:00, Loop, wenig Text), Sprung ohne Fallschirm Luke Aikins 7600 m (0e6e6c3, eingeplant 5.12. 19:00), Daedalus 88 Kanellos Kanellopoulos 115 km mit Muskelkraft (7137e82, eingeplant 6.12. 13:00), Velo auf Schnee Eric Barone 227,72 km/h (145e270, eingeplant 6.12. 19:00), Menschliche Kanonenkugel David Smith Jr. 59,43 m (79471d8, eingeplant 7.12. 13:00), Seichter Sprung Darren Taylor 11,56 m in 30 cm (d3b5cf7, eingeplant 7.12. 19:00), Haengegleiter Dustin Martin 764 km (7bf6b79, eingeplant 8.12. 13:00), Bumerang Manuel Schuetz 238 m (4efcaed, eingeplant 8.12. 19:00), Cartoon-Ruestung (ccd4c3f, gepostet 30.11. 16:00), Ballon-Hoehe Vijaypat Singhania 21'027 m (Cartoon, f951cbd, eingeplant 9.12. 13:00; Blender-Ballon verworfen). Laengster Raumflug Valeri Polyakov 437 Tage (Cartoon, 24c3283, eingeplant 9.12. 19:00). Schnellste Menschen Apollo 10 39'937 km/h (Cartoon, b330f9d, eingeplant 10.12. 13:00). Weiteste Menschen Artemis II 406'771 km (Cartoon, 7f68c10, eingeplant 10.12. 19:00). Blitz Roy Sullivan 7 Einschlaege ueberlebt (Cartoon, 255c574, eingeplant 11.12. 13:00). Amazonas-Schwimmen Martin Strel 5268 km (Cartoon, c5ecbca, eingeplant 11.12. 19:00). Floss Poon Lim 133 Tage (Cartoon, 7578ad5, eingeplant 12.12. 13:00). Auf Haenden Wien-Paris Johann Hurlinger 1400 km (Cartoon, d978e97, eingeplant 12.12. 19:00). Pferdesprung Huaso 2,47 m (Cartoon, 7f39306, eingeplant 13.12. 13:00). Aeltester Mensch Jeanne Calment 122 J. (Cartoon, 9592fd1, eingeplant 13.12. 19:00). Wheelie Masaru Abe 500 km (Cartoon, d196a92, eingeplant 14.12. 13:00). Nonstop-Flug Steve Fossett 41'467 km (Cartoon, a77d8db, eingeplant 14.12. 19:00). Naechster freier Slot: 15.12. 13:00.
Hinweis: mensch_mh.py setzt jetzt den Hautton passend zu haut (african/asian); frueher waren alle Figuren hell.
Ideen: Luftanhalten (Vitomir Maričić 29:03), Kami Rita Sherpa (Everest 32x), weitere echte Menschen-Rekorde.

### Realismus (Loris 23.11.: «nicht nur Vierecke, realistischer»)
- Foto-Texturen von ambientCG (CC0) in /home/claude/fakten/assets (Rubber004, WoodFloor041, Metal012, Fabric030, Leather037, Concrete034, Plastic010); neue per `curl -L "https://ambientcg.com/get?file=<Name>_1K-JPG.zip"`.
- HDRI von Poly Haven (CC0): dl.polyhaven.org/file/ph-assets/HDRIs/hdr/1k/<name>_1k.hdr (warehouse.hdr, studio.hdr liegen bereit); Modelle via api.polyhaven.com.
- Helfer `pbr()` in heben3d.py (Box-Projektion Color/Roughness/NormalGL). Formen rund: Drehkoerper, Bevel, Subsurf statt Kaesten; Publikum aus runden Figuren.
- Kleidung nicht trimmen (zackige Raender) - lieber Shirt/Tights; Huellen-Versatz gross genug gegen Durchstechen.
- Vorlage: heben3d.py / heben_schnitt.py (Kreuzheben 511 kg Raul Flores, 5.9.2026).

### Echte Menschen (Loris 24.11.: «Figur soll echt aussehen, viel detaillierter, Fake-Marken auf T-Shirt ok», gilt fuer alle naechsten Videos)
- Immer `mensch_echt.py` statt nur mensch_mh: ME.mensch(...) mit Foto-Haut (MakeHuman-Skins), Haaren, Augenbrauen, Wimpern, MakeHuman-Schuhen (shoes06; shoes05 hat Drei-Streifen-Look -> meiden).
- Kleidung per ME.trikot(...) mit weichen Masken (singlet/tshirt/shorts/tights), Aufdrucke per ME.logo_bild (Fantasie-Marke "NORDA", Startnummern) - keine echten Marken.
- Shirt-Huelle weiter aussen als Hose (versatz hemd .011, hose .004), sonst Flecken.
- Bewegungen glaubwuerdig (Kritik am Kreuzheben: Hebebewegung wirkte unecht) - Posen vor dem Rendern genau pruefen.
- Assets: /home/claude/assets/mhsys (CC0, makehuman_system_assets).

## Ton ohne Rauschen (25.11.)
- Loris: "Rauschen im Hintergrund weg". rk_basis.OHNE_RAUSCHEN = True: keine Rausch-Hi-Hats, keine Rausch-Riser/Wusch.
- Loris 25.11.: KEINE Geraeusche-Effekte mehr (kein geraeusche(), kein Publikum, kein Knall/Aufprall). Nur Stimme + Musik.
- everest, sprint, klippe, velo, heben, hoch, weit neu abgemischt (Commit 42392bb), Metricool-Posts auf neue Videos umgestellt. Danach sprint..weit nochmals ohne Effekte (Commit 8562016).

## Rendern (26.11.)
- Hintergrundprozesse werden kurz nach jeder Antwort gestoppt -> in Etappen im Vordergrund rendern (/tmp/sf_etappe.sh: timeout 575 + --start). Viele gleichnamige Objekte und bpy.ops nach Tausenden Objekten machen den Aufbau langsam: eindeutige Namen, Wald/Publikum zuletzt bauen.
- Titel verraten die Antwort nicht mehr (Frage statt Zahl).

## Mehr Details (Loris 26.11. 19:00: «Grafik noch besser und detaillierter»)
- Gilt fuer alle naechsten Videos. Rendern mit --skala 70 --samples 10 (statt 50/7).
- Zuschauer: echte MakeHuman-Menschen in Pose "backen" (siehe flugzeug3d.py, ZUSCH_ME) und als Instanzen verteilen, keine Kegel-Figuren mehr.
- Objekte mit Fugen/Nieten-Material, Fenstern, Beschriftung (Fantasie), Lichtern, Fahrzeugen, Flecken.

## Menschliche Arme und Bewegungen (Loris 27.11.: «Mache seine Arme menschlicher, bei jedem Video auf Menschlichkeit und Bewegungen achten»)
- Arm-IK: pole_angle -P/2 an lowerarm02 (sonst stehen die Ellbogen seitlich ab); Pol-Ziel hinter dem Koerper.
- Laufen: Arme gegengleich zu den Beinen (L = -cos, R = +cos der Schrittphase), Ellbogen ca. 90 Grad, Haende locker (Finger 0.55-0.9, Daumen 0.45).
- Hand am Gelaender: Ziel nah am Koerper (Ellbogen gebeugt), nicht gestreckt.
- Vor dem Vollrender immer 4-6 Testbilder bei skala 25 nur auf Arme/Haltung pruefen.
- Szenen mit vielen Teilen: Sammler-Klasse (bmesh, ein Objekt pro Material) statt tausender bpy.ops-Objekte (treppe3d.py).

## Wasser-Szenen (kanal3d.py, 27.11.)
- Ocean-Modifier: resolution 8, spatial 120, repeat 4 (sonst Speicher voll). Netz liegt lokal bei -60..420 -> Objekt um -180 verschieben, um zu zentrieren.
- Wellen klein halten (wave_scale .22), sonst verschwindet der Schwimmer. Wasser undurchsichtig, Schwimmer-Becken bei z -0.02, Schaumebene (Rausch-Alpha) um den Koerper.
- Rock035 fehlt in assets -> Ground054 verwenden.

## Hinweise (fall3d.py, 28.11.)
- box() mit Bevel groesser als die halbe Dicke laesst duenne Teile verschwinden (Paddelblaetter) -> duenne Teile direkt per bmesh bauen.
- Pole Vault (Duplantis) bewusst ausgelassen: Rekord aendert sich oft, aktueller Stand unsicher.

## LOOP (Loris 28.11.: «Mache eher einen Loop», Ziel: mehr Aufrufe, Schnitt ca. 2k pro Video)
- Jedes Video endet nahtlos im Anfang: letzte ~0,7 s = die Bilder direkt VOR dem ersten Bild der Aufhaenger-Einstellung (gleiche Kamera, Story-Zeit davor).
- Titel-Einblendung «1 JOB: ...» am Ende wieder ein (wie am Anfang), Rekord-Badge endet vor der Loop-Naht, Musik hat schon eine Loop-Naht.
- Sprechtext so schreiben, dass der letzte Satz in «This man has one job...» uebergeht.
## Analyse 28.11. (Metricool)
- 3D-Rekorde: Schnitt ca. 1-2k, bestes Video A380-Tanken 5,9k (Ø 14 s geschaut), Luftanhalten 2,4k, Stratosphaere 2,0k, Everest nur 336 (Ø 8 s).
- Ø Wiedergabe 8-14 s bei 25-28 s Laenge -> kuerzer werden (Ziel 20-24 s) und Loop.
- Beste Uhrzeiten laut Metricool (YouTube): 16:00 klar am staerksten, dann 10:00. Vorschlag an Loris: Slots 10:00 + 16:00 statt 13:00 + 19:00 (noch nicht umgestellt, wartet auf sein OK).

## Weniger Text, mehr Echtheit (Loris 28.11. 15:27: «keine unnötigen Informationen in die Videos, noch mehr auf die Darstellung achten, menschlicher und detaillierter»)
- Einblendungen nur noch: Titel «1 JOB: ...» am Anfang (und im Loop), die Frage (HOW FAR?/HOW FAST?), die Rekordzahl, das Rekord-Label am Schluss. Keine Zusatz-Badges (Gewichte, Vergleiche, Orte, Zaehler).
- Sprechtext knapp: nur Spannung + Rekord, keine Nebenfakten.
- Menschen: Testbilder in Nahaufnahme pruefen (Haende, Gesicht, Kleidung ohne Loecher), natuerliche Haltung, Nebenfiguren mit Bewegung.
- Kleidung: "singlet" macht bei gestreckten Armen Loecher an den Armausschnitten -> lieber "lang" (enges Langarm-Shirt) verwenden.

## Einfachere Szenen (Loris 28.11. 21:32)
- Loris: "Mache videos die einfacher sind zu animieren nimm andere weltrekorde". Ab jetzt: EINE Figur, EINE klare Bewegung, wenig Umgebung (kein Publikum, kein Ball/Schlaeger, kein Gegner).
- Tennis (Sam Groth 263 km/h) gestoppt: Dateien _tn_*.py, tennis3d.py, tnframes (30 Bilder), stimme/tennis.mp3 bleiben liegen (nicht hochgeladen).
- Aikins-Video (Netz) als Vorlage: _nz_*.py. Koerper ueber rig.matrix_world drehen (Bauchflug = Rx(90)), IK-Ziele im Koerper-System; Netz-Mulde pro Bild per Vertex; Boden 120 km mit numpy-Huegeln + Luftperspektive ueber Ray Length. Sky: sky_type MULTIPLE_SCATTERING (NISHITA gibt es nicht), aerosol_density.
- Ca. 4 h Render fuer 270 Bilder.
- Ideen (noch pruefen, nicht schon gemacht): schnellster Baseball-Wurf Aroldis Chapman 169 km/h (2010); Kugelstossen; laengste Zeit ...; Rodel 154 km/h Pfister ist nur Training, nicht offiziell -> nicht nehmen.
- Daedalus (_dd_*.py): Pilot sitzt, Fuesse per IK an rotierenden Pedalen (Kurbel-Leerobjekt), Haende am Lenker, Finger zur Faust (KF.dreh finger*-1..3 x=1.3). Meer nur als Bump-Flaeche (schnell). Folien-Gondel/Fluegel transparent -> Nahaufnahmen langsam (ca. 7 Bilder/Etappe), sonst 15-20.
- Barone (_bk_*.py): Speedski-Piste Vars wiederverwendet, ohne Publikum. Velo genau auf die Gitterflaeche setzen (boden(): bilinear 3 m), sonst schwebt es. Nahaufnahmen bei Wackeln: Kamera mitwackeln lassen, sonst verschmiert minterpolate.
- Skateboard-Rekord wurde am 22.9.2026 neu gesetzt (Diego Poncelet 151,83 km/h) -> noch zu frisch, nicht genommen.
- 29.11. Speicherplatz: alte Bildordner und unkomprimierte Videos in fakten/rekorde/videos geloescht. Dabei auch 9 alte 2D-Videos (amge, bolt, bridge, eustace, limo, roc, seawise, wadlow, zeus), die nicht im Repo waren. Loris informiert. Kuenftig nur *frames-Ordner und eigene *_3d.mp4-Zwischenstaende loeschen, die schon im Repo sind.
- Kanone (_kn_*.py): Wiese, Kanone auf Anhaenger, Luftkissen; Flugbahn ballistisch (V0 23,6 m/s, 48 Grad). Rauch = Kugeln mit Mix-Shader (Deckkraft pro Bild). Sehr schnelle Bewegungen (>1 m pro Bild) geben kurz Doppelbilder bei minterpolate.
- Windsurf-Rekord (Albeau) wurde Dez. 2024 verbessert -> unstabil, nicht genommen.
- Platsch (_pf_*.py): barfuss -> PC.stiefel hide_render=True. Wasserflaeche im Planschbecken per Vertices (Ringwelle), Tropfen ballistisch.
- Drachen (_dr_*.py): Felder = Voronoi mit Rausch-Verzerrung, Wolken = Kugelhaufen (ohne Subsurface, sonst sehr langsam). Haende ans Basisrohr: Rohr hoch genug setzen (BASIS_Z -1.3), sonst reicht die IK nicht. ~58 s pro Bild.
- Bumerang (_bm_*.py): Seitarmwurf ueber Hand-Bogen um die Schulter, Bumerangbahn als Ellipse. Figur in engem Langarm-Shirt wirkt in Nahaufnahme weiblich -> Gesicht nicht zu nah zeigen (Kamera >= 3 m).

## NEUES FORMAT Cartoon-Rekorde (Loris 30.11. 10:20: «Nicht this man has one job, mache es spannender, die Zuschauer muessen gepackt werden»)
- Ab jetzt Rekordvideos im Cartoon-Stil mit der zach-d-films-Engine (three.js), Repo-Klon /home/claude/artemnovitckii/claude-animation-skills, Projekt = engine kopieren + node_modules verlinken.
- Skript: Haken mit «If you…» (was mit DIR passieren wuerde), dann Person + Jahr, Steigerung, Wendung mit «But», Steigerung («higher than X, higher than Y»), Zahl, Schlusssatz «No … has ever …». Nie «This man has one job».
- Stimme Hope (ElevenLabs), Untertitel aus faster-whisper-Woertern. Rendern in Stuecken von 2,5 s (/tmp/zb.sh-Muster, ca. 3 min pro Stueck), dann concat + mux (30 fps, 1080x1920).
- Ablage: rekorde/cartoon/<name>.mp4 + <name>_src/. Vorlage: rekorde/cartoon/ballon_src (Kapsel, Ballon, Berg, Jet, Druckanzeige als Requisiten).
- Pruefen: Kamera nie in grossen Objekten (Ballonhuelle Radius 18 m), Innenlicht schwach halten (sonst weisses Gesicht).
- Vorlage Weltraum: rekorde/cartoon/raum_src (Erde, Sterne, Station, Sojus-Kapsel, Fallschirm, Stuhl, Knochen, Steppe, Gehzyklus). Erde von der Seite zeigen (rotation.x 1.3), sonst sieht man den weissen Pol. Figur-Farben direkt in materials.js umstellen.
- Vorlage Kapsel/Wiedereintritt: rekorde/cartoon/apollo_src (Kommandokapsel mit setHitze, Servicemodul, Mond, 3 Fallschirme, Meer, Spritzer, Bogen auf Globus, Tempo-Streifen).
- Vorlage Mondflug: rekorde/cartoon/artemis_src (Orion mit 4 Solarfluegeln, Auto auf Strasse zum Mond, Erdaufgang, gestrichelte Distanzlinie). Ideen bisher alle Weltraum: als Naechstes wieder etwas auf der Erde nehmen (Abwechslung).
- Vorlage Sturm/Figur: rekorde/cartoon/blitz_src (Blitz mit Aesten + Lichtblitz, Wolken, Regen, Huegel mit Baeumen, Feuerturm, Ranger-Hut, Zaehler-Symbole an der Kamera: y 0.68 bei z -3, sonst ausserhalb des Bildes).
- Vorlage Schwimmen/Fluss: rekorde/cartoon/amazon_src (Kraul-Pose, liegende Figur y 0 sonst unter Wasser, Kopfsprung, Piranhas unter Wasser, Zeitraffer Tag/Nacht, Luftbild-Fluss mit Linie). Objekte nur innerhalb Radius 80 (Himmelskugel).
- Vorlage Meer/Floss: rekorde/cartoon/floss_src (Wellen-Meer mit wellenY, Floss, sinkendes Schiff ohne Explosion, Fischerboot mit Segel, Sitzpose am Boden SITZ). Kamera immer so stellen, dass die Figur im schmalen 9:16-Bild ist (Breite nur ca. 0.56 x Hoehe).
- Vorlage Handstand/Stadt: rekorde/cartoon/hand_src (handGehen kopfueber mit automatischer Hoehe, Haeuser, Kirche, Eiffelturm, Landkarte). Kamera auf Becken zielen (mitte(h)), nicht auf root-Position.
- Vorlage Pferd: rekorde/cartoon/pferd_src (Pferd mit Galopp/Sprung-Beinen, Reiter als Kind des Pferdekoerpers, Hindernis mit fallender Stange, Arena). Pferdekopf: kopfG.rotation.z = -1.3 (sonst schaut er nach hinten).
- Vorlage Lebensgeschichte: rekorde/cartoon/calment_src (Frau-Figur: Bart ausgeblendet ueber Bartfarbe 0xb5562a, Dutt, Kleid; Haarfarbe pro Szene im update setzen; Jahreszahl-HUD; Velo; Torte; Oldtimer, Doppeldecker, Rakete).
- Vorlage Fahrzeug/Rennbahn: rekorde/cartoon/wheelie_src (Oval-Bahn, Roller ohne Marke, Fahrer, Uhr-HUD). ElevenLabs Stand 30.11.: ca. 35'500 von 131'000 Zeichen verbraucht.
- Vorlage Flugzeug: rekorde/cartoon/flug_src (Dreirumpf-Flugzeug ohne Logos, Piste mit Palmen, Weltkugel mit Flugroute, Cockpit mit flackernden Anzeigen, Notlandung mit Rauch).

## PAUSE
- Loris 5.12.2026 14:45: Dauerauftrag fuer 1 Woche gestoppt. Wiederaufnahme geplant am 12.12. 14:45 (Erinnerung eingeplant). Eingeplant sind Videos bis 14.12. 19:00.
