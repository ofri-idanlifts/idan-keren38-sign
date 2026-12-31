# בניית קישור חתימה ללקוח חדש

1. צרו תיקייה `tools/clients/<שם-קצר>` עם `config.json` (פרטי החוזה) ו-`page.json` (טקסטים של עמוד החתימה). אפשר להעתיק מ-`clients/afula`.
2. הריצו `tools/build.sh <שם-קצר>`.
3. העמוד נוצר ב-`<שם-קצר>/index.html` ומתפרסם בכתובת `https://ofri-idanlifts.github.io/idan-keren38-sign/<שם-קצר>/`.

שדות עיקריים ב-config.json: `client`, `elevator`, `location_html`, `comprehensive` (true = מקיף, false = ללא חלפים), `reps` (מספר נציגים), `price_html`, `excl5`, `extra6` (סעיפים נוספים בסוף סעיף 6), `start`, `end`.
