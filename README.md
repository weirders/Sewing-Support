# Sewing bench

A sewing wiki, stitch chooser and small design studio for the Singer Heavy Duty 4552. It is one HTML file with no server. Everything you write stays in your own browser.

- **Wiki**: type `[[` to search existing pages, typos allowed, and link to one. Links to missing pages show in red and create the page when tapped.
- **Stitches**: pick a job and a fabric, and compare the stitches that work, with the dial settings.
- **Test fit**: join flat pieces along their seams and close them into a 3D shape in the browser. It checks edge lengths, twisted or missing seams, and shows where cloth is tight or too full. Seams are made automatically where edges clearly belong together, and a small 3D window shows the result while you draw.
- **From a PDF**: give it a sewing pattern and it finds the pieces, tapes the sheets together, reads names and counts, and makes a design after you checked them. Scanned patterns work too.
- **Designs**: resize a zip pouch or tote, or draw your own pieces. Every size in a drawing becomes a slider, shapes can be mirrored, and sliders can be linked so they size together. Gives a cut list, fabric layout, steps, saved versions and a real-size A4 pattern.
- **Projector**: shows the pieces at real size on the cutting table. Calibrate with four corners for a slanted projection, and fill in the height of the fabric above the table.

Data is kept per browser. Use **Backup** to save a file, or to move your work to another device.

## Changing the app

Edit the files in `src/`, then run:

    node test.mjs
    node build.mjs

`build.mjs` joins them into `index.html`, which is the file GitHub Pages serves.

`vendor/` holds the PDF reader and the word reader for scanned pages. They load only when a PDF is opened.

Machine settings come from the Singer HD 4552 manual where a page number is given. The rest is general sewing practice, so test on a scrap. This project is not affiliated with Singer.
