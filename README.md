# Malaysia car makes and models

Every car make and model registered in Malaysia since 2000, with a body type (Sedan, Hatchback,
SUV, MPV, ...) for each common model. It comes from JPJ's own registration records, so it has the
cars people actually drive here: Myvi, Saga, Bezza, X50, City, Vios, Alza, Hilux and the rest,
including older ones such as the Kancil, Wira and Iswara.

Use it for "add your car" forms: pick a make, get that make's models, and fill in the body type
automatically.

| | |
|---|---|
| Makes | 109 |
| Models | 989 (674 with a body type) |
| Registrations counted | 16,098,511, from 2 Jan 2000 to 31 Oct 2026 |

## Files

| File | What it is |
|---|---|
| `data/cars.min.json` | The small one for forms (16 KB): `{ "Perodua": { "Myvi": "Hatchback", ... }, ... }`. Makes and models are ordered most-registered first in the file (JavaScript lists number-like keys such as Mazda `3` first). |
| `data/cars.json` | The full list, with JPJ category, registration count and first/last registration year per model, plus the source and licence. |
| `data/cars.csv` | The same as a flat table. |
| `data/colours.json` | JPJ's 16 colours with an English name, a swatch colour and how common each is. |
| `data/body-types.json` | The body types used, and how JPJ's categories map to them. |
| `curation/body-types.json` | The hand-checked body types (see below). |
| `scripts/build.py` | Rebuilds `data/` from the source. |
| `icons/` | Side-view car drawings for every body type, painted in any colour (see below). |

### `cars.json`

```json
{
  "source": { "name": "...", "url": "...", "licence": "CC BY 4.0 ...", "registrationsFrom": "2000-01-02", "registrationsTo": "2026-10-31" },
  "bodyTypes": ["Sedan", "Hatchback", "SUV", "MPV", "Pickup", "Van", "Coupe", "Convertible", "Wagon"],
  "makes": [
    {
      "make": "Perodua",
      "registrations": 5432728,
      "models": [
        { "model": "Myvi", "bodyType": "Hatchback", "bodyTypeSource": "curated", "jpjType": "motokar",
          "registrations": 1607859, "firstYear": 2000, "lastYear": 2026 }
      ]
    }
  ]
}
```

- `bodyType` is `null` when it is not known (see below); let the person choose in that case.
- `bodyTypeSource` is `curated` (checked by hand), `jpj` (follows from JPJ's category) or `null`.
- `firstYear` / `lastYear` are the years the model appears in the registration records. They show
  roughly when a model was sold, but the records hold some data-entry noise (a few registrations
  dated before a model's launch), so do not treat them as launch dates.

## Example: make, then model, then body type

```html
<input id="make" list="makes" placeholder="Make">   <datalist id="makes"></datalist>
<input id="model" list="models" placeholder="Model"> <datalist id="models"></datalist>
<select id="type"><option value="">Body type</option></select>
<script type="module">
const cars = await (await fetch('cars.min.json')).json();
const [make, model, type] = ['make', 'model', 'type'].map((id) => document.getElementById(id));
const fill = (list, items) => list.replaceChildren(...items.map((v) => new Option(v)));
fill(document.getElementById('makes'), Object.keys(cars));
for (const t of ['Sedan', 'Hatchback', 'SUV', 'MPV', 'Pickup', 'Van', 'Coupe', 'Convertible', 'Wagon']) type.add(new Option(t));
make.addEventListener('change', () => fill(document.getElementById('models'), Object.keys(cars[make.value] || {})));
model.addEventListener('change', () => { const t = cars[make.value]?.[model.value]; if (t) type.value = t; });
</script>
```

A `<datalist>` still accepts anything typed, so a car that is not on the list is never blocked.

## Car pictures

![Every body type in every JPJ colour](icons/preview.png)

`icons/car-icons.js` draws a front three-quarter view of each body type in any colour, so a red SUV shows as a red
SUV. It is one small file with no dependencies, and the drawings are SVG, so they stay sharp at any
size.

```js
import { carSvg } from './car-icons.js';
el.innerHTML = carSvg('SUV', 'red');           // a JPJ colour word, an English name or a #hex
el.innerHTML = carSvg(type, 'Pearl White');     // the last colour word it knows wins: white
```

- An unknown or empty body type draws a sedan; an unknown colour draws it grey.
- The picture has a title and `aria-label` such as "red SUV".
- `icons/svg/<type>.svg` are the same nine drawings as plain files. Each one is painted with
  `currentColor`, so when you put it inline in a page, CSS `color` sets the paint.
- `node scripts/build-icons.mjs` writes `icons/svg/` and `icons/preview.html` again after a change
  to the drawings.

## How it is made

1. `scripts/build.py` downloads JPJ's yearly registration files (`cars_<year>.parquet`) from
   data.gov.my into `raw/` (not committed; about 15 MB).
2. It counts registrations per make and model, leaves out `Unknown` models and any model with fewer
   than 10 registrations (those are mostly typos in the registry), and orders everything by how
   many are registered.
3. Body type:
   - JPJ records each car as one of `motokar`, `jip`, `motokar_pelbagai_utiliti`, `pick_up` or
     `window_van`. `jip` becomes SUV, `motokar_pelbagai_utiliti` MPV, `pick_up` Pickup and
     `window_van` Van.
   - `motokar` covers sedans, hatchbacks, coupes and convertibles together, and `window_van` also
     holds people-carriers such as the Alphard. For those, `curation/body-types.json` gives the body
     type by hand, covering every such model with at least 300 registrations.
   - The 315 rarer `motokar` models without a curated entry have `bodyType: null`.
   - The curated list says what most cars of that model on Malaysian roads are. Some models were
     sold in more than one body (the Mazda 3 as sedan and hatchback, for example); those carry the
     more common one.

To rebuild:

```sh
python -m pip install -r scripts/requirements.txt
python scripts/build.py            # downloads missing years, rebuilds data/
python scripts/build.py --refresh  # downloads every year again after data.gov.my updates
```

## Corrections

Body types are the part done by hand, so corrections are welcome: edit
`curation/body-types.json` (keys are `Make|Model`, spelt exactly as in `data/cars.csv`), run the
build, and send the change. The build refuses a body type that is not in the list above.

## Licence

- **Data** (`data/`): derived from *Car Registrations* by the Road Transport Department Malaysia
  (JPJ), published on [data.gov.my](https://data.gov.my/data-catalogue/registration_transactions_car)
  under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). This derived data and the
  curated body types are also shared under CC BY 4.0. If you use it, credit JPJ / data.gov.my as
  the source.
- **Code and drawings** (`scripts/`, `icons/`): MIT, see `LICENSE`.

This project is not affiliated with JPJ or data.gov.my.
