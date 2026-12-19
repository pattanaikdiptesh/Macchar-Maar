# Machhar Maar

Dadaji ki neend bachane wala tap game. Machhar Dadaji ko kaatne aate hain, aap tap karke unhe maarte ho.

**Abhi khelo:** https://pattanaikdiptesh.github.io/Macchar-Maar/

## Kaise khelein

- Machhar par tap karo, wo wahin khatam.
- Machhar ne kaat liya to Dadaji ki neend ghatti hai. Neend khatam, game khatam.
- Lagatar maarne par combo badhta hai (x5 tak).
- Sunehri tiger machhar tez hote hain aur 3 point dete hain.
- Khali palang par tap mat karna, Dadaji ko lagegi.

## Chalane ke tareeke

`index.html` ko browser mein khol do. Ya local server se:

```bash
python3 -m http.server 8000
```

phir `http://localhost:8000` kholo.

## Files

- `index.html`: page ka structure
- `style.css`: sab styling
- `script.js`: poora game (canvas drawing, game logic, sound)

## Notes

- Best score aur awaaz ki setting browser ke `localStorage` mein save hoti hai.
- Fonts (Baloo 2 aur Hind) Google Fonts se aate hain. Internet na ho to fallback fonts dikhte hain.
- Koi build step ya dependency nahi hai.

## License

MIT License. Details `LICENSE` file mein hain.
