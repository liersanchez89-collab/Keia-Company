# Mis gastos

App personal para controlar gastos, conectada con la tarjeta del banco. Es independiente de KEIA: comparte
repositorio, pero no código, ni base de datos, ni la publicación en Vercel (y no lleva «Novedades»).

- **Resumen:** gastado en el mes, comparación con el mes anterior al mismo día, categorías y últimos seis meses.
- **Movimientos:** buscar, cambiar la categoría (la app aprende el comercio si se lo dices), notas, apuntar a mano.
- **Límites:** tope mensual por categoría.
- **Ajustes:** conectar la tarjeta, importar el extracto del banco (CSV o pegado desde Excel) y exportar.

## Probarla en el ordenador

```bash
cd gastos
npm install
npm run dev
```

Sin configurar nada funciona en modo local: los datos se guardan solo en ese navegador y no hay banco.

## Ponerla en marcha con la tarjeta

La conexión la hace [Enable Banking](https://enablebanking.com), un intermediario autorizado (PSD2). Para cuentas propias
tiene un modo gratuito. Es **solo de lectura**: la app no puede mover dinero ni ve tu contraseña del banco.

**1. Base de datos.** En [supabase.com](https://supabase.com) crea un proyecto nuevo (no uses el de KEIA).
   - SQL Editor: pega `supabase/schema.sql` y ejecútalo.
   - Authentication → Users → Add user: tu correo y una contraseña larga.
   - Authentication → Sign In / Providers: desactiva que se puedan registrar usuarios nuevos.

**2. Publicarla.** En [vercel.com](https://vercel.com) importa este repositorio como proyecto nuevo y pon `gastos` en
**Root Directory**. Apunta la dirección que te da, p. ej. `https://mis-gastos.vercel.app/`.

**3. Enable Banking.** Entra en [enablebanking.com/cp](https://enablebanking.com/cp/) → API applications y añade una:
   - Entorno **Production** y, como *redirect URL*, la dirección del paso 2 con la barra final.
   - Deja que genere la clave: se descarga un archivo `.pem`. Guárdalo; no lo subas al repositorio.
   - La aplicación nace inactiva. Pulsa **Activate by linking accounts** y enlaza la cuenta de tu tarjeta.
     Solo se podrán leer las cuentas enlazadas ahí.

**4. Variables.** En Vercel → Settings → Environment Variables rellena las de `.env.example` y vuelve a publicar:

| Variable | De dónde sale |
|---|---|
| `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY` | Supabase → Project Settings → API |
| `SUPABASE_SERVICE_ROLE_KEY` | El mismo sitio. **Secreta** |
| `EMAIL_PERMITIDO` | Tu correo del paso 1 |
| `ENABLE_BANKING_APP_ID` | El id de la aplicación (es también el nombre del `.pem`) |
| `ENABLE_BANKING_PRIVATE_KEY` | Todo el texto del `.pem`. **Secreta** |
| `APP_URL` | La dirección, idéntica a la *redirect URL* |
| `CRON_SECRET` | Una contraseña larga al azar. **Secreta** |

**5. Conectar.** Abre la app → Ajustes → *Conectar mi tarjeta* → elige el banco y autoriza todas las casillas.

## Cosas que conviene saber

- Se actualiza sola cada mañana y con el botón *Actualizar ahora*. Los bancos limitan las lecturas diarias (unas 4 sin ti delante).
- El permiso dura como mucho 180 días; Ajustes dice cuántos quedan. Renovarlo no duplica ni borra nada.
- Qué bancos salen y si dan los movimientos de una tarjeta **de crédito** aparte depende de cada banco. Las de débito salen en su cuenta.
- El recibo mensual de la tarjeta de crédito va a «Traspasos» para no contar dos veces sus compras. Si solo conectas la
  cuenta y no la tarjeta, cámbiale la categoría.
- Lo que esté en otra moneda se ve en la lista, pero no se suma.

## Pruebas

`npm test` comprueba los cálculos, la importación de extractos y la conversión de los datos del banco.
