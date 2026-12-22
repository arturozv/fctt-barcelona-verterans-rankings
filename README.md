# FCTT Barcelona veterans ranking tracker

Tracks how the [veterans table tennis ranking](https://www.rtbtt.com/lligues2627/ranquing/absolut_veterans.pdf)
changes over the season. Unofficial; data from RTBTT.

## Collector

A GitHub Actions job checks the PDF four times a day. When the data has changed it:

- saves a snapshot in `data/SEASON/TIMESTAMP.csv.gz` (one row per player and team)
- archives the original PDF in the `pdfs-SEASON` release

If the PDF fails validation, the job fails and nothing is saved.
`TIMESTAMP` is the "Actualitzat" time printed in the PDF (Barcelona time).

Every new season, update `SEASON` in `.github/workflows/collect.yml`.

## Development

```bash
python3 -m venv .venv
.venv/bin/pip install -r requirements.txt
.venv/bin/python -m unittest discover -s tests
.venv/bin/python collector/collect.py 2627
```
