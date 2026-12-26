# Open database

Powers `/data`. Tables live in the `civicpie` schema of the Master Supabase project and are not
directly readable. The site calls `public.civicpie_stats()` and `public.civicpie_search()` with the anon key
(`CIVICPIE_DB_URL`, `CIVICPIE_DB_ANON_KEY`).

Reload from the CSVs in `diamitani/civicpie-data` (folder `open/data`):

1. Run `open_data.sql`.
2. `SURL=… SKEY=… SBM=… python3 db/load.py <folder with the csv.gz files>`
3. Run `functions.sql` (indexes, counts, the two read functions), then `clean.sql`.

`load.py` stops if the database passes 420 MB, because the free plan turns read-only at 500 MB.
On a full reload, truncate the `od_*` tables first.
