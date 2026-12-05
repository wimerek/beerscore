# Beer Styles — information package

Data as of 2026-12-04. Ranges: BJCP 2021 (primary) and Brewers Association 2026. Anything not sourced is left empty. Machine-readable version: `beer-styles.json`.

## How to read this (zoom levels)

- **Zoom 1 — families:** Ale, Lager, Wild/Sour, and Barrel-aged (a *treatment*, not a style).
- **Zoom 2 — 15 main styles,** grouped under the 7 style families used by the Hunt List.
- **Zoom 3 — sub-styles & details:** West Coast / Hazy / Double / Session IPA, German vs Czech Pils, imperial and barrel-aged stout, single-hop IPAs, fresh-hop, hops, example beers.

## Ale vs lager in plain words

- **Ale:** top-fermenting yeast, fermented warmer and faster; fruitier and flexible; most hoppy and dark beers.
- **Lager:** bottom-fermenting yeast, fermented cool then conditioned cold; clean and crisp. Pilsner and Helles are lagers.
- **Wild/sour:** wild yeast and/or souring bacteria, or kettle-soured; tart and funky.
- **Barrel-aged:** a treatment applied to a base beer (e.g., imperial stout); not its own style.
- Hybrids: Kölsch and Cream Ale use ale yeast but cold-condition and taste lager-like.
(Plain-language explainer from general brewing knowledge; BJCP tags label styles top-/bottom-fermented.)

## The tree

```
Ale [ale, zoom 1]
  - American Pale Ale [american-pale-ale, zoom 2]
  - Blonde Ale [blonde-ale, zoom 2]
    - Cream Ale [cream-ale, zoom 3]
  - Kölsch [kolsch, zoom 2]
  - Wheat Beer [wheat-beer, zoom 2]
    - Hefeweizen (Weissbier) [hefeweizen, zoom 3]
    - American Wheat [american-wheat, zoom 3]
  - American IPA [american-ipa, zoom 2]
    - West Coast IPA [west-coast-ipa, zoom 3]
    - Hazy / New England IPA [hazy-ipa, zoom 3]
    - Double / Imperial IPA [double-ipa, zoom 3]
      - Triple IPA [triple-ipa, zoom 3] (low prominence)
    - Session IPA [session-ipa, zoom 3]
    - Black IPA [black-ipa, zoom 3] (low prominence)
    - English IPA [english-ipa, zoom 3]
    - Single-hop IPA (e.g., Mosaic, Citra) [single-hop-ipa, zoom 3]
    - Fresh-Hop Ale [fresh-hop-ale, zoom 3]
  - Amber / Red Ale [amber-ale, zoom 2]
  - Brown Ale [brown-ale, zoom 2]
  - Porter [porter, zoom 2]
    - English Porter [english-porter, zoom 3]
    - American Porter [american-porter, zoom 3]
  - Stout [stout, zoom 2]
    - Irish Dry Stout [irish-dry-stout, zoom 3]
    - Sweet / Milk Stout [sweet-stout, zoom 3]
    - Oatmeal Stout [oatmeal-stout, zoom 3]
    - American Stout [american-stout, zoom 3]
    - Imperial Stout [imperial-stout, zoom 3]
      - Barrel-aged Imperial Stout [barrel-aged-stout, zoom 3]
  - Barleywine & Strong Ale [barleywine-strong-ale, zoom 2]
Lager [lager, zoom 1]
  - Pilsner [pilsner, zoom 2]
    - Czech / Bohemian Pilsner [czech-pilsner, zoom 3]
    - German Pils [german-pils, zoom 3]
    - West Coast Pilsner [west-coast-pilsner, zoom 3]
  - Helles & Pale Lager [pale-lager, zoom 2]
    - Munich Helles [munich-helles, zoom 3]
    - American Lager [american-lager, zoom 3]
    - Mexican-style Pale Lager [mexican-style-pale-lager, zoom 3]
  - Amber Lager [amber-lager, zoom 2]
    - Vienna Lager [vienna-lager, zoom 3]
    - Märzen / Oktoberfest [maerzen-festbier, zoom 3]
    - Mexican-style Amber Lager [mexican-style-amber-lager, zoom 3]
  - Dark Lager [dark-lager, zoom 2]
    - Schwarzbier [schwarzbier, zoom 3]
Wild / Sour [wild-sour, zoom 1]
  - Sour & Wild Ale [sour-wild-ale, zoom 2]
    - Berliner Weisse [berliner-weisse, zoom 3]
    - Gose [gose, zoom 3]
    - American Wild Ale [american-wild-ale, zoom 3]
    - Saison / Farmhouse [saison, zoom 3] (low prominence)
Barrel-aged [barrel-aged, zoom 1, treatment]
```

Hunt-List style families (zoom 2 groups): **IPA**, **Pale/Session**, **Lager/Pils**, **Amber/Brown**, **Dark**, **Barrel-aged**, **Sour/Wild**

## Styles by Hunt-List family

### IPA
Hop-forward, bitter pale ales and their stronger/hazier/darker variants.

**American IPA** (`american-ipa`, zoom 2, parent `ale`)
- A decidedly hoppy, bitter, moderately strong pale ale with a clean, dryish finish.
  - Prominent citrus/pine/tropical hop aroma and flavor
  - Medium-high to very high bitterness
  - Clean malt base lets the hops show
- ABV 5.5–7.5% · IBU 40–70 · SRM 6–14 — American IPA (21A); BA 2026 (American-Style India Pale Ale): ABV 6.3–7.5%, IBU 50–70, SRM 4–12
- Flavor tags: citrus, tropical, pine, resin, floral
- Hunt-List styles: IPA - American
- Try: Breakside IPA, IPA, Fresh Squeezed IPA

**West Coast IPA** (`west-coast-ipa`, zoom 3, parent `american-ipa`)
- A pale, clear, dry IPA with sharp, resinous/piney bitterness and a crisp finish.
  - Paler and drier than the standard American IPA
  - Highly attenuated (dry)
  - Caramel malt not wanted
- ABV 6.3–7.5% · IBU 50–75 · SRM 2–6 — West Coast-Style India Pale Ale
- Flavor tags: pine, resin, citrus, crisp
- Hunt-List styles: —
- Try: Total Domination NW IPA
- Name/origin: BJCP: 'really just a type of American IPA'; BA lists it as its own style.
- Note: Ninkasi Total Domination is described by the brewer as lighter, bone-dry and less bitter; used as a fit, not a verified 'West Coast' label.

**Hazy / New England IPA** (`hazy-ipa`, zoom 3, parent `american-ipa`)
- An IPA that is soft, juicy and cloudy: huge fruity hop aroma, low perceived bitterness.
  - Late/dry hopping for tropical/stone-fruit aroma
  - Fuller, softer body (oats/wheat)
  - Low perceived bitterness despite lots of hops
- ABV 6–9% · IBU 25–60 · SRM 3–7 — Hazy IPA (21C); BA 2026 (Juicy or Hazy India Pale Ale): ABV 6.3–7.5%, IBU 20–50, SRM 3–7
- Flavor tags: tropical, citrus, stone-fruit
- Hunt-List styles: IPA - New England / Hazy, Pale Ale - New England / Hazy
- Try: Ripe, Phaser Hazy IPA, Alpenhaze Hazy IPA
- Name/origin: New England, 2010s; also called NEIPA.

**Double / Imperial IPA** (`double-ipa`, zoom 3, parent `american-ipa`)
- A bigger, stronger, more intensely hopped IPA, with a similar balance.
  - More hops and more malt for strength
  - Higher ABV, medium-full body
  - Same hop-forward balance as American IPA
- ABV 7.5–10% · IBU 60–100 · SRM 6–14 — Double IPA (22A); BA 2026 (American-Style Imperial or Double India Pale Ale): ABV 7.6–10.6%, IBU 65–100, SRM 2–7
- Flavor tags: resin, pine, citrus, tropical
- Hunt-List styles: IPA - Imperial / Double
- Try: Sticky Hands, Tricerahops Double IPA, Hop Venom
- Name/origin: Called 'Imperial' too; American, 1990s.

**Session IPA** (`session-ipa`, zoom 3, parent `american-ipa`)
- An IPA's hop character at lower strength so it's drinkable in volume.
  - Session strength: ABV about 3.0–5.0% (BJCP)
  - Hoppy aroma, lighter body
  - Easier to drink more than one
- ABV 3–5% · IBU — · SRM — — BJCP 21B strength classification (Session); BA 2026 (Session India Pale Ale): ABV 0.5–5%, IBU 20–55, SRM 3–12
- Flavor tags: citrus, tropical, crisp
- Hunt-List styles: —
- Try: no beer on the list
- Note: BJCP gives only a strength class (ABV 3.0–5.0%), no IBU/SRM; BA's separate range is stored as alt.

**Black IPA** (`black-ipa`, zoom 3, parent `american-ipa`) — low prominence
- An IPA with dark malt: dry, hop-forward, dark brown/black, with gentle roast.
  - IPA balance in a dark beer
  - Debittered roast malts, not burnt
  - Hops stay in front
- ABV 5.5–9% · IBU 50–90 · SRM 25–40 — Specialty IPA: Black IPA (21B) (21B)
- Flavor tags: pine, resin, chocolate, coffee
- Hunt-List styles: —
- Try: no beer on the list

**English IPA** (`english-ipa`, zoom 3, parent `american-ipa`)
- The original IPA: pale, bitter and hoppy but more toasty-malty and earthy than American IPA.
  - Earthy/floral English hops
  - More bread/toast malt, more yeast fruit
  - Less hop-dominant than American IPA
- ABV 5–7.5% · IBU 40–60 · SRM 6–14 — English IPA (12C)
- Flavor tags: herbal, floral, bready
- Hunt-List styles: —
- Try: no beer on the list
- Name/origin: Name from shipments to India (late 1700s–1820s); the 'invented for the voyage' story is popular legend (BJCP 12C notes Hodgson did not create the style).
- Note: Parent is american-ipa here only for layout; historically American IPA descends from English IPA.

**Triple IPA** (`triple-ipa`, zoom 3, parent `double-ipa`) — low prominence
- An informal step beyond Double IPA: very high ABV and hop load.
  - ABV typically well above a double
  - Even bigger malt body to carry the hops
  - Marketing term, not a BJCP/BA style
- ABV/IBU/SRM: not sourced (varies with base beer or informal term)
- Flavor tags: resin, pine, citrus, tropical
- Hunt-List styles: IPA - Triple
- Try: Notorious Triple IPA
- Name/origin: Informal term; not in BJCP 2021 or BA 2026.

**Single-hop IPA (e.g., Mosaic, Citra)** (`single-hop-ipa`, zoom 3, parent `american-ipa`)
- A regular IPA built on one hop variety so the hop's own character is the point.
  - Not a separate style: balance is still IPA
  - Hop name tells you the flavor (see hops)
  - BJCP: classic IPAs with special hops stay American IPA
- ABV/IBU/SRM: not sourced (varies with base beer or informal term)
- Flavor tags: citrus, tropical, stone-fruit
- Hunt-List styles: —
- Try: Citra IPA
- Name/origin: A showcase beer, not a separate style (BJCP).
- Note: Example id is by name (Citra IPA); whether it is strictly single-hop was not verified.

**Fresh-Hop Ale** (`fresh-hop-ale`, zoom 3, parent `american-ipa`)
- An ale (often an IPA or pale) brewed with hops picked and used within hours, giving green, resinous, juicy flavor; seasonal each fall.
  - Hops used within ~72 hours of harvest (BA)
  - Green/grassy, chlorophyll character
  - Drink fresh; once a year
- ABV/IBU/SRM: not sourced (varies with base beer or informal term)
- Flavor tags: resin, citrus, herbal, pine
- Hunt-List styles: —
- Try: Cowiche Canyon Fresh Hop Ale, Fresh Hop Fiend, Fresher Than Fresh
- Name/origin: BA: hops used within ~72 hours of harvest.
- Note: BA guides: 'Fresh Hop Beer' is its own category; Fresh Hop IPAs go there, not under IPA.

### Pale/Session
Lighter, easier beers: pale ale, blonde/Kölsch/cream ale, wheat beers. Hunt-list also files hazy pale ales here.

**American Pale Ale** (`american-pale-ale`, zoom 2, parent `ale`)
- A golden-to-amber ale where American hops lead but malt keeps it balanced and easy to drink.
  - Hop-forward but moderate bitterness
  - Clean fermentation, supportive bread/toast malt
  - BJCP: modern versions are often just lower-gravity IPAs
- ABV 4.5–6.2% · IBU 30–50 · SRM 5–10 — American Pale Ale (18B); BA 2026 (American-Style Pale Ale): ABV 4.4–5.4%, IBU 30–50, SRM 4–7
- Flavor tags: citrus, pine, floral, bready
- Hunt-List styles: Pale Ale - American
- Try: Field 41 Yakima Pale Ale

**Blonde Ale** (`blonde-ale`, zoom 2, parent `ale`)
- A light, golden, lightly fruity or bready ale with low bitterness; the easy 'house ale'.
  - Low hop, low bitterness
  - Clean, light malt
  - Brewed to be approachable
- ABV 3.8–5.5% · IBU 15–28 · SRM 3–6 — Blonde Ale (18A); BA 2026 (Golden or Blonde Ale): ABV 4.1–5.1%, IBU 15–25, SRM 3–7
- Flavor tags: crisp, bready
- Hunt-List styles: —
- Try: no beer on the list

**Kölsch** (`kolsch`, zoom 2, parent `ale`)
- A pale, delicate, clean beer fermented with ale yeast but conditioned cold, so it tastes lager-like.
  - Ale yeast, cold conditioned (hybrid)
  - Delicate fruitiness, light hop bite
  - Appellation tied to Cologne (Köln)
- ABV 4.4–5.2% · IBU 18–30 · SRM 3.5–5 — Kölsch (5B); BA 2026 (German-Style Koelsch): ABV 4.8–5.3%, IBU 22–30, SRM 3–6
- Flavor tags: crisp, floral
- Hunt-List styles: —
- Try: no beer on the list
- Name/origin: Named for Köln (Cologne); name is a protected appellation (BJCP 5B).

**Wheat Beer** (`wheat-beer`, zoom 2, parent `ale`)
- Beers brewed with a large share of wheat: soft and refreshing, from clove-and-banana German hefeweizen to the cleaner American wheat.
  - Wheat gives a soft, fuller body and hazy look
  - German yeast gives banana/clove; American versions use clean yeast
  - Low bitterness
- ABV 4–5.6% · IBU 8–30 · SRM 2–6 — Union of BJCP ranges: Weissbier; American Wheat Beer
- Flavor tags: crisp, spicy, citrus
- Hunt-List styles: —
- Try: no beer on the list

**Cream Ale** (`cream-ale`, zoom 3, parent `blonde-ale`)
- A pale, smooth, lager-like American ale that is sparkling and lightly sweet.
  - Ale yeast, lager-like cleanliness
  - Low hop, light corn/grain sweetness
  - Very light body
- ABV 4.2–5.6% · IBU 8–20 · SRM 2–5 — Cream Ale (1C); BA 2026 (American-Style Cream Ale): ABV 4.3–5.7%, IBU 10–22, SRM 2–5
- Flavor tags: crisp, vanilla
- Hunt-List styles: Cream Ale
- Try: Cali Creamin’

**Hefeweizen (Weissbier)** (`hefeweizen`, zoom 3, parent `wheat-beer`)
- Bavarian wheat beer: cloudy, banana-and-clove yeast character, very soft.
  - Banana and clove from the yeast
  - Wheat gives creamy body
  - Hardly any hop
- ABV 4.3–5.6% · IBU 8–15 · SRM 2–6 — Weissbier (10A)
- Flavor tags: spicy, crisp
- Hunt-List styles: —
- Try: no beer on the list

**American Wheat** (`american-wheat`, zoom 3, parent `wheat-beer`)
- A cleaner, hoppier American take on wheat beer, with no banana/clove.
  - Clean yeast, fruity or citrusy hops
  - Light wheat softness
  - Very approachable
- ABV 4–5.5% · IBU 15–30 · SRM 3–6 — American Wheat Beer (1D)
- Flavor tags: citrus, crisp
- Hunt-List styles: —
- Try: no beer on the list

### Lager/Pils
Pilsner and other pale lagers.

**Pilsner** (`pilsner`, zoom 2, parent `lager`)
- A pale, crisp, hop-bitter lager with a clean finish; the ancestor of most of the world's beer.
  - Bottom-fermented, cold-conditioned: very clean
  - Noble-type hop aroma (herbal/floral) and firm bitterness
  - Pale gold, bright, dry finish
- ABV 4.2–5.8% · IBU 22–45 · SRM 2–6 — Union of BJCP ranges: German Pils; Czech Premium Pale Lager
- Flavor tags: crisp, floral, herbal, bready
- Hunt-List styles: Pilsner - German, Pilsner - Other
- Try: Pilsner, Chuckanut Pilsner, Premium Pilsner
- Name/origin: Named for Plzeň (Pilsen), Bohemia, 1842.

**Helles & Pale Lager** (`pale-lager`, zoom 2, parent `lager`)
- Easy-drinking pale lagers with low hop presence: Munich Helles, American lager, Mexican-style lager.
  - Malt-leaning or neutral, low bitterness
  - Very clean and highly drinkable
  - Best served cold
- ABV 4.2–5.4% · IBU 8–22 · SRM 2–5 — Union of BJCP ranges: Munich Helles; American Lager
- Flavor tags: crisp, bready
- Hunt-List styles: —
- Try: no beer on the list

**Munich Helles** (`munich-helles`, zoom 3, parent `pale-lager`)
- A gold German lager: smooth, soft malt, restrained hops, dry finish.
  - Malty without sweetness
  - Subtle herbal hops
  - Refreshing everyday beer
- ABV 4.7–5.4% · IBU 16–22 · SRM 3–5 — Munich Helles (4A)
- Flavor tags: bready, crisp
- Hunt-List styles: —
- Try: no beer on the list
- Name/origin: 'Helles' = pale; Munich, 1894.

**American Lager** (`american-lager`, zoom 3, parent `pale-lager`)
- Very pale, highly carbonated, light-bodied, neutral lager with little bitterness.
  - Little hop or malt flavor
  - Very high carbonation, served very cold
  - Yeast character is what sets brands apart
- ABV 4.2–5.3% · IBU 8–18 · SRM 2–3.5 — American Lager (1B)
- Flavor tags: crisp
- Hunt-List styles: —
- Try: no beer on the list

**Mexican-style Pale Lager** (`mexican-style-pale-lager`, zoom 3, parent `pale-lager`)
- A light, crisp, lightly hopped lager in the Mexican tradition, often served with lime.
  - Very light and crisp
  - Low bitterness
  - Added to BA's list recently
- ABV 4.5–5% · IBU 15–22 · SRM 3–5 — Mexican-Style Pale Lager
- Flavor tags: crisp
- Hunt-List styles: —
- Try: no beer on the list
- Note: BA values read from the mirror copy of the 2026 PDF.

**Czech / Bohemian Pilsner** (`czech-pilsner`, zoom 3, parent `pilsner`)
- The original Pilsner: golden, rich bready malt and firm, soft, floral-herbal bitterness.
  - More malt richness and body than German Pils
  - Saaz-type hops
  - Rounded, long finish
- ABV 4.2–5.8% · IBU 30–45 · SRM 3.5–6 — Czech Premium Pale Lager (3B); BA 2026 (Czech-Style Pale Lager): ABV 4.6–5.1%, IBU 20–45, SRM 4–7
- Flavor tags: bready, floral, herbal, crisp
- Hunt-List styles: Pilsner - Other
- Try: Chuckanut Pilsner

**German Pils** (`german-pils`, zoom 3, parent `pilsner`)
- Paler, drier, crisper Pilsner with more pronounced hop bitterness.
  - Lighter color and drier than Czech
  - Crisp, assertive bitterness
  - Clean grain with floral hops
- ABV 4.4–5.2% · IBU 22–40 · SRM 2–4 — German Pils (5D)
- Flavor tags: crisp, floral, herbal
- Hunt-List styles: Pilsner - German
- Try: Pilsner

**West Coast Pilsner** (`west-coast-pilsner`, zoom 3, parent `pilsner`)
- A Pilsner with a more assertive, American-hop character: still crisp and clean, more hop aroma.
  - Pilsner base with American hops
  - Higher bitterness and aroma than classic pils
  - Clean lager finish
- ABV 5–6% · IBU 30–50 · SRM 2.5–6.5 — West Coast-Style Pilsener
- Flavor tags: citrus, crisp, floral
- Hunt-List styles: —
- Try: no beer on the list
- Note: BA values read from the mirror copy of the 2026 PDF.

### Amber/Brown
Caramel-and-toast middle of the color spectrum (amber ale, brown ale, amber lager).

**Amber Lager** (`amber-lager`, zoom 2, parent `lager`)
- Toasty, lightly caramel amber lagers: Vienna, Märzen/Oktoberfest, Mexican amber.
  - Malt-forward toast and bread without roast
  - Clean lager finish
  - Amber to copper
- ABV 4.7–6.3% · IBU 18–30 · SRM 8–17 — Union of BJCP ranges: Vienna Lager; Märzen
- Flavor tags: malty, bready, caramel
- Hunt-List styles: —
- Try: no beer on the list

**Amber / Red Ale** (`amber-ale`, zoom 2, parent `ale`)
- A moderate-strength ale with caramel malt up front and American hops in support.
  - Caramel/crystal malt sweetness
  - Moderate citrusy hop
  - Smooth, medium-full body
- ABV 4.5–6.2% · IBU 25–40 · SRM 10–17 — American Amber Ale (19A)
- Flavor tags: caramel, malty, citrus, floral
- Hunt-List styles: Red Ale - American Amber / Red
- Try: The Original Amber Ale

**Brown Ale** (`brown-ale`, zoom 2, parent `ale`)
- A brown, malt-forward ale with nutty/chocolate notes and a touch of roast; American versions add hops.
  - Toasty, nutty malt
  - Light chocolate, no strong roast
  - American versions are hoppier than English
- ABV 4.3–6.2% · IBU 20–30 · SRM 18–35 — American Brown Ale (19C)
- Flavor tags: malty, caramel, chocolate
- Hunt-List styles: —
- Try: no beer on the list

**Vienna Lager** (`vienna-lager`, zoom 3, parent `amber-lager`)
- Soft toasty amber lager: bread crust, light caramel, no roast.
  - Toasty Vienna malt
  - Gentle noble hops
  - Dry-ish, clean finish
- ABV 4.7–5.5% · IBU 18–30 · SRM 9–15 — Vienna Lager (7A)
- Flavor tags: bready, malty, caramel
- Hunt-List styles: —
- Try: no beer on the list

**Märzen / Oktoberfest** (`maerzen-festbier`, zoom 3, parent `amber-lager`)
- Rich amber festival lager: toast, bread, a little sweetness.
  - Rich malt, clean finish
  - Stronger than Vienna
  - Name means 'March beer'
- ABV 5.6–6.3% · IBU 18–24 · SRM 8–17 — Märzen (6A)
- Flavor tags: malty, bready, caramel
- Hunt-List styles: —
- Try: no beer on the list
- Name/origin: 'Märzen' = 'March beer'.

**Mexican-style Amber Lager** (`mexican-style-amber-lager`, zoom 3, parent `amber-lager`)
- A light amber lager with toasty malt and low bitterness.
  - Amber but light-bodied
  - Low bitterness
  - Vienna-lager heritage
- ABV 4–5.5% · IBU 12–25 · SRM 7–15 — Mexican-Style Amber Lager
- Flavor tags: malty, bready
- Hunt-List styles: —
- Try: no beer on the list
- Note: BA values read from the mirror copy of the 2026 PDF.

### Dark
Roasted dark beers: porter, stout, dark lager, strong dark ale.

**Dark Lager** (`dark-lager`, zoom 2, parent `lager`)
- Dark lagers that taste of toasted bread and light chocolate rather than strong roast.
  - Munich malt toast and bread
  - Smooth, clean lager finish
  - Dark brown to black
- ABV 4.5–5.6% · IBU 18–28 · SRM 17–28 — Munich Dunkel (8A)
- Flavor tags: malty, bready, chocolate
- Hunt-List styles: —
- Try: no beer on the list

**Porter** (`porter`, zoom 2, parent `ale`)
- Dark ale with roasted-malt chocolate/coffee notes, moderate strength; stouts descend from it.
  - Roast without the sharp edge of stout
  - Chocolate/toffee malt
  - American versions are stronger and hoppier
- ABV 4–6.5% · IBU 18–50 · SRM 20–40 — Union of BJCP ranges: English Porter; American Porter
- Flavor tags: roast, chocolate, coffee, malty
- Hunt-List styles: Porter - American
- Try: Black Butte Porter, Robust Porter, Powerhouse Porter
- Name/origin: London, early 1700s; the single-inventor story is disputed.

**Stout** (`stout`, zoom 2, parent `ale`)
- Black, roasty beers: dry Irish stout, sweet/milk and oatmeal stouts, American stout, and imperial stout.
  - Roasted barley gives coffee/dark chocolate
  - Range from dry & light (Irish) to sweet or huge (imperial)
  - Descends from porter
- ABV 3.8–7% · IBU 20–75 · SRM 22–40 — Union of BJCP ranges: Irish Stout; Sweet Stout; Oatmeal Stout; American Stout
- Flavor tags: roast, coffee, chocolate
- Hunt-List styles: Stout - Foreign / Export, Stout - Smoked
- Try: Tsunami, Black Cauldron

**Barleywine & Strong Ale** (`barleywine-strong-ale`, zoom 2, parent `ale`)
- The strongest ale a brewery makes: rich, malty, often sweet, deep amber to brown, sometimes hop-heavy in the American style.
  - Very high gravity and ABV, intense malt
  - Aged well; often winter/vintage releases
  - American versions are hoppier
- ABV 8–12% · IBU 50–100 · SRM 9–18 — American Barleywine (22C)
- Flavor tags: malty, caramel, toffee
- Hunt-List styles: Strong Ale - Other, Barleywine - English
- Try: Quilter's Irish Death
- Note: The hunt-list files Quilter's Irish Death as 'Strong Ale - Other' (Dark) and barrel-aged barleywine under Barrel-aged.

**Schwarzbier** (`schwarzbier`, zoom 3, parent `dark-lager`)
- Black lager with only gentle roast: smooth, dry, not heavy.
  - Dark color, light body
  - Mild roast without bitterness
  - Clean lager finish
- ABV 4.4–5.4% · IBU 20–35 · SRM 19–30 — Schwarzbier (8B)
- Flavor tags: roast, chocolate, crisp
- Hunt-List styles: —
- Try: no beer on the list

**English Porter** (`english-porter`, zoom 3, parent `porter`)
- Brown-black ale with toast, caramel and light chocolate; gentle roast.
  - Softer than stout
  - Malt-driven with moderate hops
  - Moderate strength
- ABV 4–5.4% · IBU 18–35 · SRM 20–30 — English Porter (13C)
- Flavor tags: roast, chocolate, toffee, malty
- Hunt-List styles: —
- Try: no beer on the list

**American Porter** (`american-porter`, zoom 3, parent `porter`)
- A stronger, more aggressive, more roasty-hoppy porter.
  - Chocolate/coffee roast, stronger and hoppier than English
  - Often drier
  - Medium-full body
- ABV 4.8–6.5% · IBU 25–50 · SRM 22–40 — American Porter (20A)
- Flavor tags: roast, chocolate, coffee
- Hunt-List styles: Porter - American
- Try: Black Butte Porter, Robust Porter

**Irish Dry Stout** (`irish-dry-stout`, zoom 3, parent `stout`)
- Black, dry, roasty, light-bodied stout; coffee-like and very drinkable.
  - Roasted barley bitterness and dryness
  - Light body, low ABV
  - Often creamy (nitro)
- ABV 3.8–5% · IBU 25–45 · SRM 25–40 — Irish Stout (15B)
- Flavor tags: roast, coffee, chocolate
- Hunt-List styles: —
- Try: no beer on the list

**Sweet / Milk Stout** (`sweet-stout`, zoom 3, parent `stout`)
- A stout sweetened with lactose: dark chocolate and coffee-with-cream.
  - Lactose sweetness
  - Fuller body
  - Low bitterness
- ABV 4–6% · IBU 20–40 · SRM 30–40 — Sweet Stout (16A)
- Flavor tags: chocolate, coffee, roast, malty
- Hunt-List styles: —
- Try: no beer on the list

**Oatmeal Stout** (`oatmeal-stout`, zoom 3, parent `stout`)
- A smooth, silky stout with oats and a nutty-roasty character.
  - Oats for silky body
  - Moderate roast
  - Less sweet than milk stout
- ABV 4.2–5.9% · IBU 25–40 · SRM 22–40 — Oatmeal Stout (16B)
- Flavor tags: roast, chocolate, malty
- Hunt-List styles: —
- Try: no beer on the list

**American Stout** (`american-stout`, zoom 3, parent `stout`)
- A roasty stout with more American hop bitterness and aroma.
  - Assertive roast and hops
  - Medium-full body
  - Stronger than Irish stout
- ABV 5–7% · IBU 35–75 · SRM 30–40 — American Stout (20B)
- Flavor tags: roast, coffee, chocolate, pine
- Hunt-List styles: Stout - Foreign / Export
- Try: Tsunami
- Note: Pelican Tsunami is listed on the hunt-list as Foreign/Export stout (BJCP 16D territory); nearest style shown here.

**Imperial Stout** (`imperial-stout`, zoom 3, parent `stout`)
- A very strong, rich, intensely roasty-chocolatey stout.
  - Very high ABV and body
  - Dark fruit, coffee, chocolate
  - Ages well
- ABV 8–12% · IBU 50–90 · SRM 30–40 — Imperial Stout (20C)
- Flavor tags: roast, coffee, chocolate, malty
- Hunt-List styles: Stout - Imperial / Double, Stout - Imperial / Double Oatmeal, Stout - Russian Imperial
- Try: Cavatica Stout, Dark Star, Grandfather Raven
- Name/origin: Name goes back to export stouts said to be sent to Russia (BJCP says 'said to').

### Barrel-aged
Hunt-list bucket for beers that are barrel-aged versions of other styles. In the tree this is the treatment node, not a separate beer style.

**Barrel-aged Imperial Stout** (`barrel-aged-stout`, zoom 3, parent `imperial-stout`)
- An imperial stout aged in bourbon/spirit barrels: vanilla, oak, bourbon, boozy and smooth.
  - Barrel is a treatment on the base beer
  - Bourbon, vanilla, oak on top of roast
  - Usually 10–16% ABV
- ABV/IBU/SRM: not sourced (varies with base beer or informal term)
- Flavor tags: bourbon, vanilla, roast, chocolate, coffee
- Hunt-List styles: Stout - Imperial / Double, Stout - Imperial / Double Oatmeal, Stout - Russian Imperial, Winter Ale, Barleywine - English
- Try: The Abyss, Bourbon Barrel-Aged Dark Star, Super Nebula, Midnight Still, Tough Love, B-Bomb
- Note: No numeric range: BJCP and BA both say values vary with the base style (typically above average). Hunt-list also files fremont-b-bomb (imperial winter ale) and a barleywine here.

### Sour/Wild
Sours, wild ales and (at low prominence) saison/farmhouse.

**Sour & Wild Ale** (`sour-wild-ale`, zoom 2, parent `wild-sour`)
- Beers deliberately made tart and/or funky with bacteria and wild yeast.
  - Lactic tartness and/or Brettanomyces funk
  - Range from light and salty (gose) to complex barrel-aged wild ales
  - Strength and color vary with the base beer
- ABV/IBU/SRM: not sourced (varies with base beer or informal term)
- Flavor tags: tart, funky
- Hunt-List styles: Wild Ale - American
- Try: The Broken Truck, Sahalie
- Note: No single numeric range: BJCP and BA both say values vary with the base beer.

**Berliner Weisse** (`berliner-weisse`, zoom 3, parent `sour-wild-ale`)
- A light, low-alcohol, tart wheat beer.
  - Clean lactic sourness
  - Very low hop and low ABV
  - Pale and sparkling
- ABV 2.8–3.8% · IBU 3–8 · SRM 2–3 — Berliner Weisse (23A)
- Flavor tags: tart, crisp
- Hunt-List styles: —
- Try: no beer on the list

**Gose** (`gose`, zoom 3, parent `sour-wild-ale`)
- A tart, lightly salty, spiced wheat beer.
  - Lactic tartness
  - Salt and coriander
  - Low strength
- ABV 4.2–4.8% · IBU 5–12 · SRM 3–4 — Gose (23G)
- Flavor tags: tart, spicy, crisp
- Hunt-List styles: —
- Try: no beer on the list
- Name/origin: Named for the Gose river (Goslar), Germany.

**American Wild Ale** (`american-wild-ale`, zoom 3, parent `sour-wild-ale`)
- A beer fermented with Brettanomyces and/or bacteria, often aged in barrels; funky, tart, complex.
  - Brett funk and/or lactic tartness
  - Often barrel-aged blends
  - Wide range of strength
- ABV/IBU/SRM: not sourced (varies with base beer or informal term)
- Flavor tags: funky, tart, stone-fruit, floral
- Hunt-List styles: Wild Ale - American
- Try: The Broken Truck, Sahalie
- Note: No numeric range: 'variable by base style' in both BJCP and BA.

**Saison / Farmhouse** (`saison`, zoom 3, parent `sour-wild-ale`) — low prominence
- A dry, peppery, fruity Belgian farmhouse ale; not necessarily sour.
  - Spicy/peppery yeast, very dry
  - Low-to-moderate strength standard
  - Hunt-list files it with Sour/Wild
- ABV 3.5–7% · IBU 20–35 · SRM 5–14 — Saison (25B)
- Flavor tags: spicy, stone-fruit, crisp
- Hunt-List styles: Farmhouse Ale - Saison
- Try: Nectarine Première
- Note: Range 3.5–7.0% spans BJCP's table (3.5–5.0) and standard (5.0–7.0) strengths; BJCP also has a 'super' (higher ABV) version not included.

## Hops and single-hop IPAs

A 'Mosaic IPA' or 'Citra IPA' is a regular IPA made with one hop variety — not a separate style (BJCP: classic IPAs with special hops stay American IPA).

| Hop | Origin | Aroma (Yakima Chief) | Flavor tags |
|---|---|---|---|
| Cascade | USA; USDA program, released 1972 | grapefruit, floral, pine, herbal, grassy | citrus, floral, pine, herbal |
| Centennial | USA; bred 1974, released by Washington State University 1990 | lemon, floral, orange, tropical, woody | citrus, floral, tropical |
| Simcoe | USA; Yakima Chief Ranches, released 2000 | citrus, grapefruit, stone fruit, tropical, woody; 'earthy, piney' | citrus, pine, stone-fruit, tropical |
| Amarillo | USA; discovered/introduced by Virgil Gamache Farms, Washington | orange, grapefruit, stone fruit; floral, herbal, woody | citrus, stone-fruit, floral, herbal, spicy |
| Citra | USA; Hop Breeding Company (HBC 394), released 2007 | citrus, stone fruit, tropical, woody; lime and orange nuances | citrus, tropical, stone-fruit |
| Mosaic | USA; Hop Breeding Company (HBC 369), released 2012; daughter of Simcoe | berry, citrus, tropical, stone fruit; woody and herbal support | berry, citrus, tropical, stone-fruit |

The Yakima Valley (Washington) has about 75% of US hop acreage and over 77% of the crop (WSU). Per Hop Growers of America, Washington had 31,198 of the 41,654 Pacific Northwest hop acres harvested in 2025 (~75%), and the PNW states produce ~99% of US hops.

## Spectrum: axes

| Axis | Type | Basis |
|---|---|---|
| Light → dark | **numeric** (SRM) | Midpoint of the style's sourced SRM range (BJCP 2021, else BA 2026). null when no range is sourced. |
| Soft/malty → bitter | **numeric** (IBU) | Midpoint of sourced IBU range. Caveat from BA/BJCP: hazy/juicy IPAs taste far softer than their IBU number. |
| Mild → strong | **numeric** (% ABV) | Midpoint of sourced ABV range. |
| Malt-led → hop-led | **judgment** (1–5) | Judgment (1 = malt/roast/yeast-led, 3 = balanced, 5 = hop-dominant) based on the 'Overall Impression'/'balance' wording in BJCP and BA. Not a measured number. |
| Clean → tart/funky | **judgment** (0–4) | Judgment (0 = clean, 1 = yeast-character such as banana/clove or oak/spirit notes, 2 = rustic/peppery, 3 = clearly tart, 4 = funky/wild). Not measured. |

Placement table (midpoints of primary ranges; blank = not sourced):

| Style | SRM | IBU | ABV | Hop↔malt (1–5) | Funk (0–4) |
|---|---|---|---|---|---|
| Amber / Red Ale | 13.5 | 32.5 | 5.35 | 3 | 0 |
| Amber Lager | 12.5 | 24 | 5.5 | 2 | 0 |
| American IPA | 10 | 55 | 6.5 | 5 | 0 |
| American Pale Ale | 7.5 | 40 | 5.35 | 4 | 0 |
| Barleywine & Strong Ale | 13.5 | 75 | 10 | 3 | 0 |
| Blonde Ale | 4.5 | 21.5 | 4.65 | 2 | 0 |
| Brown Ale | 26.5 | 25 | 5.25 | 2 | 0 |
| Dark Lager | 22.5 | 23 | 5.05 | 1 | 0 |
| Helles & Pale Lager | 3.5 | 15 | 4.8 | 2 | 0 |
| Kölsch | 4.25 | 24 | 4.8 | 2 | 0 |
| Pilsner | 4 | 33.5 | 5 | 3 | 0 |
| Porter | 30 | 34 | 5.25 | 2 | 0 |
| Sour & Wild Ale |  |  |  | 1 | 4 |
| Stout | 31 | 47.5 | 5.4 | 2 | 0 |
| Wheat Beer | 4 | 19 | 4.8 | 1 | 1 |
| American Lager | 2.75 | 13 | 4.75 | 1 | 0 |
| American Porter | 31 | 37.5 | 5.65 | 3 | 0 |
| American Stout | 35 | 55 | 6 | 3 | 0 |
| American Wheat | 4.5 | 22.5 | 4.75 | 2 | 0 |
| American Wild Ale |  |  |  | 1 | 4 |
| Barrel-aged Imperial Stout | 35 | 70 |  | 2 | 1 |
| Berliner Weisse | 2.5 | 5.5 | 3.3 | 1 | 3 |
| Black IPA | 32.5 | 70 | 7.25 | 4 | 0 |
| Cream Ale | 3.5 | 14 | 4.9 | 2 | 0 |
| Czech / Bohemian Pilsner | 4.75 | 37.5 | 5 | 3 | 0 |
| Double / Imperial IPA | 10 | 80 | 8.75 | 5 | 0 |
| English IPA | 10 | 50 | 6.25 | 3 | 0 |
| English Porter | 25 | 26.5 | 4.7 | 2 | 0 |
| Fresh-Hop Ale |  |  |  | 5 | 0 |
| German Pils | 3 | 31 | 4.8 | 3 | 0 |
| Gose | 3.5 | 8.5 | 4.5 | 1 | 3 |
| Hazy / New England IPA | 5 | 42.5 | 7.5 | 5 | 0 |
| Hefeweizen (Weissbier) | 4 | 11.5 | 4.95 | 1 | 1 |
| Imperial Stout | 35 | 70 | 10 | 2 | 0 |
| Irish Dry Stout | 32.5 | 35 | 4.4 | 2 | 0 |
| Mexican-style Amber Lager | 11 | 18.5 | 4.75 | 2 | 0 |
| Mexican-style Pale Lager | 4 | 18.5 | 4.75 | 1 | 0 |
| Munich Helles | 4 | 19 | 5.05 | 2 | 0 |
| Märzen / Oktoberfest | 12.5 | 21 | 5.95 | 1 | 0 |
| Oatmeal Stout | 31 | 32.5 | 5.05 | 1 | 0 |
| Saison / Farmhouse | 9.5 | 27.5 | 5.25 | 2 | 2 |
| Schwarzbier | 24.5 | 27.5 | 4.9 | 1 | 0 |
| Session IPA |  |  | 4 | 4 | 0 |
| Single-hop IPA (e.g., Mosaic, Citra) |  |  |  | 5 | 0 |
| Sweet / Milk Stout | 35 | 30 | 5 | 1 | 0 |
| Triple IPA |  |  |  | 5 | 0 |
| Vienna Lager | 12 | 24 | 5.1 | 2 | 0 |
| West Coast IPA | 4 | 62.5 | 6.9 | 5 | 0 |
| West Coast Pilsner | 4.5 | 40 | 5.5 | 4 | 0 |

## How styles change (relationships)

Each line: what changes in plain words, then the sourced direction of ABV / IBU / SRM (midpoint comparison). `?` = not sourced.

| From → To | What changes | Why (short) | ABV | IBU | SRM | Hop vs malt |
|---|---|---|---|---|---|---|
| Munich Helles → Pilsner | Add noticeably more hop bitterness and aroma; drier, same color and strength. | more hops, drier | about the same (-0.05) | up (+14.5) | about the same (+0) | more hop-forward |
| Pilsner → American Pale Ale | Swap lager for ale yeast and American hops: more fruity-citrusy hop flavor, slightly more color. | ale yeast, American hops, slightly darker | about the same (+0.35) | up (+6.5) | up (+3.5) | more hop-forward |
| American Pale Ale → American IPA | More hops everywhere, higher bitterness, a bit stronger. | more hops, more bitter, slightly stronger | up (+1.15) | up (+15) | up (+2.5) | more hop-forward |
| American IPA → Double / Imperial IPA | Everything bigger: more hops, more malt, more alcohol, similar balance. | more hops, more alcohol | up (+2.25) | up (+25) | about the same (+0) | about the same |
| Pilsner → Amber Lager | Shift from hops to malt: more toast and caramel, darker, a touch stronger, less bitter. | more malt, less hop, darker | up (+0.5) | down (-9.5) | up (+8.5) | more malt-forward |
| Amber Lager → Brown Ale | Darker, nuttier, a little roast; ale yeast instead of lager. | darker malt, ale yeast | about the same (-0.25) | about the same (+1) | up (+14) | about the same |
| Brown Ale → Porter | Darker and roastier, chocolate and coffee notes, slightly stronger. | darker malt, more roast | about the same (+0) | up (+9) | up (+3.5) | about the same |
| Porter → Stout | More roasted barley: drier and more coffee-bitter. | more roast, drier | about the same (+0.15) | up (+13.5) | about the same (+1) | about the same |
| Stout → Imperial Stout | Much stronger and richer, with more body, more roast and more bitterness. | much more alcohol, richer | up (+4.6) | up (+22.5) | up (+4) | about the same |
| Imperial Stout → Barrel-aged Imperial Stout | Same beer rested in bourbon/spirit barrels: vanilla, oak, bourbon, smoother, boozier. | aged in barrels | up (typical) | ? | ? | about the same |
| West Coast IPA → American IPA | A bit darker and rounder, slightly less dry and sharp. | less dry, slightly more malt | down (-0.4) | down (-7.5) | up (+6) | about the same |
| American IPA → Hazy / New England IPA | Cloudy, juicy and soft: more fruity aroma, less bitterness, fuller body, higher strength. | less filtered, fruitier, softer, less bitter | up (+1) | down (-12.5) | down (-5) | about the same |
| Hazy / New England IPA → Double / Imperial IPA | Stronger and more bitter again, with more malt backbone. | more alcohol, more bitter | up (+1.25) | up (+37.5) | up (+5) | about the same |
| Double / Imperial IPA → Triple IPA | Even stronger, even more hops. | more alcohol, more hops | ? | ? | ? | about the same |
| Kölsch → Berliner Weisse | Add tartness and wheat; lighter in alcohol. | tart, lower alcohol | down (-1.5) | down (-18.5) | down (-1.75) | more malt-forward |
| Berliner Weisse → Gose | Same light tartness plus salt and coriander. | salty, spiced | up (+1.2) | about the same (+3) | about the same (+1) | about the same |
| Gose → American Wild Ale | From clean tartness to funky, complex, often stronger. | funkier, more complex | ? | ? | ? | about the same |
| American Wild Ale → Barrel-aged | Aged in wine/spirit barrels: oak, vanilla, extra complexity. | aged in barrels | up (typical) | ? | ? | ? |
| American Pale Ale → Amber / Red Ale | More caramel malt, darker amber, hops step back. | more malt, darker | about the same (+0) | down (-7.5) | up (+6) | more malt-forward |
| Amber / Red Ale → Brown Ale | Darker, nutty, less hoppy. | darker malt | about the same (-0.1) | down (-7.5) | up (+13) | more malt-forward |
| Blonde Ale → American Pale Ale | More hops and malt; more flavor. | more hops, more malt | up (+0.7) | up (+18.5) | up (+3) | more hop-forward |
| Cream Ale → Blonde Ale | Slightly more hop and malt character than cream ale. | bit more hops | about the same (-0.25) | up (+7.5) | about the same (+1) | about the same |
| Kölsch → Blonde Ale | Same pale and clean, but fully ale-conditioned and a bit hoppier. | warm-conditioned | about the same (-0.15) | about the same (-2.5) | about the same (+0.25) | about the same |
| Czech / Bohemian Pilsner → German Pils | Paler, drier and crisper with a harder bitter bite. | paler, drier, crisper | about the same (-0.2) | down (-6.5) | down (-1.75) | about the same |
| Pilsner → West Coast Pilsner | Add American hop aroma and a bit more strength. | more hops, American hops | up (+0.5) | up (+6.5) | about the same (+0.5) | more hop-forward |
| Munich Helles → American Lager | Lighter, thinner, even less hop and malt. | lighter, thinner | about the same (-0.3) | down (-6) | about the same (-1.25) | more malt-forward |
| Helles & Pale Lager → Mexican-style Pale Lager | Light, crisp, very low bitterness. | lighter, crisper | about the same (-0.05) | about the same (+3.5) | about the same (+0.5) | more malt-forward |
| Amber Lager → Mexican-style Amber Lager | Light-bodied, low-bitterness amber lager. | lighter body | down (-0.75) | down (-5.5) | down (-1.5) | about the same |
| Vienna Lager → Märzen / Oktoberfest | Richer, a bit stronger, maltier. | more malt, stronger | up (+0.85) | about the same (-3) | about the same (+0.5) | more malt-forward |
| Amber Lager → Dark Lager | Darker, toastier, a bit of chocolate. | darker malt | down (-0.45) | about the same (-1) | up (+10) | more malt-forward |
| Dark Lager → Schwarzbier | A bit more roast but still light-bodied. | a bit more roast | about the same (-0.15) | about the same (+4.5) | up (+2) | about the same |
| English Porter → American Porter | Stronger, more hop and roast. | more hops, stronger | up (+0.95) | up (+11) | up (+6) | more hop-forward |
| Stout → American Stout | More hops and bitterness. | more hops | up (+0.6) | up (+7.5) | up (+4) | more hop-forward |
| Stout → Irish Dry Stout | Lighter and drier than average stout. | lighter, drier | down (-1) | down (-12.5) | up (+1.5) | about the same |
| Stout → Sweet / Milk Stout | Sweeter and fuller. | sweeter | down (-0.4) | down (-17.5) | up (+4) | more malt-forward |
| Stout → Oatmeal Stout | Silkier body. | silkier | about the same (-0.35) | down (-15) | about the same (+0) | more malt-forward |
| American IPA → Session IPA | Same hop flavor at lower alcohol and lighter body. | lower alcohol | down (-2.5) | ? | ? | more malt-forward |
| American IPA → Single-hop IPA (e.g., Mosaic, Citra) | Same IPA, one hop variety so its flavor stands alone. | one hop | ? | ? | ? | about the same |
| American IPA → Fresh-Hop Ale | Fresh, green and resinous; made once a year in fall. | fresh hops, seasonal | ? | ? | ? | about the same |
| American IPA → Black IPA | Dark color with gentle roast; still hop-led. | darker malt | up (+0.75) | up (+15) | up (+22.5) | more malt-forward |
| English IPA → American IPA | More hop aroma and citrus/pine, less toasty malt and yeast fruit. | American hops, cleaner | about the same (+0.25) | up (+5) | about the same (+0) | more hop-forward |
| Hefeweizen (Weissbier) → American Wheat | Cleaner and hoppier; no banana/clove. | clean yeast, more hops | about the same (-0.2) | up (+11) | about the same (+0.5) | more hop-forward |
| Double / Imperial IPA → Barleywine & Strong Ale | Maltier, sweeter, darker and stronger; hops step back. | more malt, darker | up (+1.25) | down (-5) | up (+3.5) | more malt-forward |

## Journeys

Ordered paths of neighboring styles.

### Light & crisp → hoppy
_Crosses from lager to ale between Pilsner and Pale Ale._

1. **Munich Helles** · no list beer
2. **Pilsner** — Add noticeably more hop bitterness and aroma; drier, same color and strength. _(more hops, drier)_ · Try: Pilsner
3. **American Pale Ale** — Swap lager for ale yeast and American hops: more fruity-citrusy hop flavor, slightly more color. _(ale yeast, American hops, slightly darker)_ · Try: Field 41 Yakima Pale Ale
4. **American IPA** — More hops everywhere, higher bitterness, a bit stronger. _(more hops, more bitter, slightly stronger)_ · Try: Breakside IPA
5. **Double / Imperial IPA** — Everything bigger: more hops, more malt, more alcohol, similar balance. _(more hops, more alcohol)_ · Try: Sticky Hands

### Pale → black → barrel
_Crosses from lager to ale between Amber Lager and Brown Ale. No amber lager or brown ale on the list yet._

1. **Pilsner** · Try: Pilsner
2. **Amber Lager** — Shift from hops to malt: more toast and caramel, darker, a touch stronger, less bitter. _(more malt, less hop, darker)_ · no list beer
3. **Brown Ale** — Darker, nuttier, a little roast; ale yeast instead of lager. _(darker malt, ale yeast)_ · no list beer
4. **Porter** — Darker and roastier, chocolate and coffee notes, slightly stronger. _(darker malt, more roast)_ · Try: Black Butte Porter
5. **Stout** — More roasted barley: drier and more coffee-bitter. _(more roast, drier)_ · Try: Tsunami
6. **Imperial Stout** — Much stronger and richer, with more body, more roast and more bitterness. _(much more alcohol, richer)_ · Try: Cavatica Stout
7. **Barrel-aged Imperial Stout** — Same beer rested in bourbon/spirit barrels: vanilla, oak, bourbon, smoother, boozier. _(aged in barrels)_ · Try: The Abyss

### IPA ladder: dry → juicy → huge
_Not a single straight line: West Coast→American→Hazy trades dryness for softness; Hazy→Double→Triple adds strength._

1. **West Coast IPA** · Try: Total Domination NW IPA
2. **American IPA** — A bit darker and rounder, slightly less dry and sharp. _(less dry, slightly more malt)_ · Try: Breakside IPA
3. **Hazy / New England IPA** — Cloudy, juicy and soft: more fruity aroma, less bitterness, fuller body, higher strength. _(less filtered, fruitier, softer, less bitter)_ · Try: Ripe
4. **Double / Imperial IPA** — Stronger and more bitter again, with more malt backbone. _(more alcohol, more bitter)_ · Try: Sticky Hands
5. **Triple IPA** — Even stronger, even more hops. _(more alcohol, more hops)_ · Try: Notorious Triple IPA

### Clean → tart → funky → barrel
_No Kölsch, Berliner or Gose on the list; the wild ales are listed under Sour/Wild._

1. **Kölsch** · no list beer
2. **Berliner Weisse** — Add tartness and wheat; lighter in alcohol. _(tart, lower alcohol)_ · no list beer
3. **Gose** — Same light tartness plus salt and coriander. _(salty, spiced)_ · no list beer
4. **American Wild Ale** — From clean tartness to funky, complex, often stronger. _(funkier, more complex)_ · Try: The Broken Truck
5. **Barrel-aged** — Aged in wine/spirit barrels: oak, vanilla, extra complexity. _(aged in barrels)_ · Try: Sahalie

## Sources

- **BJCP 2021 Beer Style Guidelines** — https://www.bjcp.org/download/2021_Guidelines_Beer.pdf  
  Vital Statistics (ABV/IBU/SRM) and History notes; per-style pages are at https://www.bjcp.org/style/2021/<category>/<id>/<slug>/ (e.g. https://www.bjcp.org/style/2021/21/21A/american-ipa/). Read from the PDF.
- **Brewers Association 2026 Beer Style Guidelines (updated 12/31/2025)** — https://cdn.brewersassociation.org/wp-content/uploads/2025/12/19140641/2026_BA_Beer_Style_Guidelines.pdf  
  Ale styles read from the official PDF via WebFetch. Lager/hybrid/Fresh Hop sections read from a copy of the same document hosted at https://brewersguild.org.nz/wp-content/uploads/2026/04/2026_BA_Beer_Style_Guidelines.pdf because the official CDN refused direct download. BA gives ABV as 'ABW (ABV)'; ABV values here are the ABV ones.
- **BA: 2026 Beer Style Guidelines Now Available (2026-01-13)** — https://www.brewersassociation.org/association-news/2026-beer-style-guidelines-now-available/  
  Adds Rice Lager; names West Coast-Style Pilsener, Italian-Style Pilsener, Czech and Mexican-Style Lagers as recent additions.
- **Yakima Chief Hops variety pages** — https://www.yakimachief.com/variety/mosaic-brand  
  Also /variety/citra-brand, /variety/simcoe-brand, /variety/centennial, /variety/cascade, /variety/amarillo-brand.
- **Haas: Amarillo** — https://www.johnihaas.com/products/hops/amarillo/  
  Amarillo arose from open pollination, introduced by Virgil Gamache Farms, Washington State.
- **WSU Hop Economics Working Group** — https://ses.wsu.edu/hop-economics-working-group/  
  Yakima Valley ~75% of US hop acreage, >77% of the US crop.
- **Hop Growers of America 2025 Statistical Report (Jan 2026)** — https://www.usahops.org/img/blog_pdf/508.pdf  
  Washington = 31,198 of 41,654 Pacific Northwest acres harvested in 2025; Washington ~75% of PNW production.

## Gaps (left null)

- No numeric range: Sour & Wild Ale, Triple IPA, Single-hop IPA (e.g., Mosaic, Citra), Fresh-Hop Ale, Barrel-aged Imperial Stout, American Wild Ale.
- ABV only: Session IPA (BJCP gives only the strength class 3.0–5.0%).
- Union ranges (umbrella styles) are min/max across the listed BJCP styles, not a published range.
- Saison range 3.5–7.0% merges BJCP table and standard strength; BJCP's stronger version is not included.
- BA values for Mexican-style lagers and West Coast Pilsener were read from a mirror copy of the BA 2026 PDF (official CDN refused download). BA ranges for lager sections have not been cross-checked line by line against the official file.
- No example beer on the list: Helles, American lager, amber lager, brown ale, blonde, Kölsch, wheat, Berliner, Gose, Session IPA.
