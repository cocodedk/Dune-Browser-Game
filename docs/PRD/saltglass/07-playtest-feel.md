# Playtest for feel, 2026-12-03

An Opus agent played from the title to day 20 with mouse clicks only. Its report, verbatim:

I played from the title screen, through the opening and the first tithe, to the second tithe on day 20, using mouse clicks only and checking every screenshot. Normal difficulty, invest route (two clans pledged, a Harvester bought, both tithes paid in full). I did not edit the repo and did not start a server; my headless browser is closed.

All screenshots are in `/tmp/claude-1000/s/259422994938/scratchpad/feel/shots/`; below I give only the file name.

## Top 10 changes, ranked

1. **[high] Too much dead time after the opening.**
   - **What feels bad:** The whole opening is done by day 1, about 1.5 real minutes. The first tithe target (90) is met on day 6, then six idle days follow. From day 12 to day 20 nothing happens except a daily "Crews deliver X saltglass" message. After tithe 1 the only goal is "Act 1 continues: strengthen your position before the next tithe", which gives nothing concrete to do. At 1× a day is 60 seconds of waiting.
   - **Fix:** Put a choice or event every 1–2 days (a clan request, a storm, Joss's prospecting offer coming back, a Company audit). Give a concrete goal after tithe 1, such as "buy a skiff and find Pale Cistern". Add a "skip to next event" button.
   - **Screenshots:** `37.png`, `r2-0.png` … `r2-19.png`, `40.png`

2. **[high] The world has no sense of place.**
   - **What feels bad:** Every location is the same empty brown box with hollow circles labelled Speak, Trade and Depart. Port Lumen is three teal rectangles. The map is repeating sine-wave stripes with tiny markers. It shows no routes, crews, glass fields or storms. The grey dots (unknown places) show nothing when you hover over them.
   - **Fix:** Even rough placeholder art helps: one backdrop per place (wreck hull, port) and the speaker standing in the scene. On the map, draw routes between known places, show crews and fields as icons, and move the traveller along the route. Give the grey dots a tooltip such as "Unknown, send a crew to prospect".
   - **Screenshots:** `10.png`, `intro-4.png`, `08.png`, `30.png`

3. **[high] The side panel is overloaded and hides the key buttons.**
   - **What feels bad:** Ledger, destinations, crews, shop, place stats, pledge, gift and event log all share one narrow scrolling column. Pledge, Gift and the shop sit below the fold. The panel scrolls itself away and stays there. The Trade circle in the scene does nothing visible, and the shop is buried in the sidebar.
   - **Fix:** Use tabs or sections that fold away. Put place actions (Pledge, Gift, Trade) in the scene next to Speak. Make Trade open a shop window.
   - **Screenshots:** `21.png`, `33.png`, `34.png`

4. **[high] The numbers contradict each other.**
   - **What feels bad:**
     - The top bar says "your saltglass 60" while the place panel says "Saltglass stock 5.0".
     - The ledger says "expected 150 · 60 TO SPARE" next to "0.0 saltglass a day".
     - Projected yield "0.9–8.6/day" is too wide to plan with.
     - The objective says "Loyalty must reach 60" while the panel says "Trust".
     - "time 12:00" looks like a clock but is a counter, and travel and log times are in real seconds ("6 sec away", "1200s").
   - **Fix:** Label the place figure as the clan's own stock. Show one expected yield. Use days and half-days for time. Pick one word for trust.
   - **Screenshots:** `08.png`, `15.png`, `21.png`

5. **[med] Routine actions stack confirmations.**
   - **What feels bad:** A pledge takes three clicks: a bottom-left prompt, a side-panel button, then a confirm window. A crew order takes a prompt plus an "Issue order" window. But spending 100 saltglass on a Harvester has no confirm at all.
   - **Fix:** Make routine actions one click with an undo message. Confirm only expensive or permanent spends.
   - **Screenshots:** `17.png`, `18.png`, `19.png`, `20.png`, `38.png`

6. **[med] The big moments fall flat, and there are no sounds.**
   - **What feels bad:** Pledging a clan, the first delivery and paying a tithe in full each get only a grey message and a log line. The source code has only an ambient wind loop: no sound for clicks, deliveries, pledges or tithes.
   - **Fix:** Add a short sound and a banner for pledge, first delivery and tithe paid. Show a "+8 trust" pop-up next to the trust bar, and a small tick sound for each daily delivery.
   - **Screenshots:** `19.png`, `25a-gift1.png`, `36.png`

7. **[med] Some text is hard to read.**
   - **What feels bad:** On the map, the top-left checklist is dark text with a heavy shadow on sand, and it is illegible. Much of the other text is small, italic and low-contrast grey: the difficulty descriptions, "Too far to walk…" under destinations, and panel hints.
   - **Fix:** Put the checklist on a dark backing plate. Use at least 13–14 px, avoid italic for body text, and raise contrast.
   - **Screenshots:** `42-crop-topleft.png`, `02.png`, `08.png`

8. **[med] The opening dialogue is mostly click-through.**
   - **What feels bad:** Castellan Brannock takes five one-option replies ("Show me the rest.", "And what it becomes?") and never says a number; the ledger shows them only after he finishes. Joss mentions "two fields you are working flat" before you have any crew, which breaks the fiction.
   - **Fix:** Cut Brannock to two exchanges and highlight the ledger while he speaks. Show Joss's line only once the player has crews.
   - **Screenshots:** `06.png`, `07.png`, `11.png`

9. **[med/low] Internal names leak into the screen.**
   - **What feels bad:**
     - The crew dropdown shows code ids: "terns_keel (40 hands)".
     - The shop is "Meko's stock", but no Meko is among the people in Ninefathom.
     - Buy buttons are a bare "100" with no "Buy".
     - An order button "Port Lumen Glass 5" appears and then disappears.
     - Each event log line shows its icon twice (💬 💬).
   - **Fix:** Show real names, label the buy buttons, explain or remove the shop owner, and show each icon once.
   - **Screenshots:** `39a-select.png`, `34.png`, `19.png`

10. **[low/med] The economy sends mixed signals.**
    - **What feels bad:**
      - Choosing "Invest" drops the objective bar from 60/90 to 20/90, which feels like a penalty.
      - Field yields fall every day (8.6 to 7.0) with no warning.
      - The second crew got no "send them to work" prompt, unlike the first.
      - The tithes run 90, then 100, then 30 with no explanation.
    - **Fix:** Show the expected total, not the current stock, on the invest route. Warn when a field is thinning. Give every new crew the same prompt. Explain the tithe schedule.
    - **Screenshots:** `25.png`, `26.png`, `41.png`

## Three things that already feel good

- **Guidance in the first two minutes.** The objective banner with checkmarks, the "Show —" and "Why?" links, and pointer labels like "Check the ledger" and "Pay the tithe" meant I never wondered what to do next. See `08.png`, `21.png`, `35.png`.
- **The tithe ledger and the tithe window.** The red "SHORT BY 30" flipping to green "60 TO SPARE" after assigning a crew is a clear, satisfying change. The window's "pay in full" and "smallest part" choices are easy to understand. Buying the Harvester visibly raised the projected yield, which felt like a real lever. See `08.png` → `21.png`, `35.png`, `39.png`.
- **Respect for the player's time and attention.** The clock pauses during conversations. The speed buttons work, autosave works ("Day 20 — saved 2m ago"), and gifts, purchases and deliveries each get a message. The dialogue has a distinct voice. See `25a-gift1.png`, `42.png`.
