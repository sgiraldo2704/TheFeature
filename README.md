# TheFeature

Plugin de Claude Code: entra un requerimiento, sale un proyecto probado, revisado y documentado.

## Requisitos
Claude Code, el plugin `codex` (openai/codex-plugin-cc), Git, Node 22+ y GitHub CLI (`gh`) con la sesión iniciada.

Para capturas locales, Chrome instalado o `CHROME_PATH` con la ruta al ejecutable. El formato de configuración está en [scripts/capturar.mjs](scripts/capturar.mjs).

## Instalar

```powershell
claude plugin marketplace add "$HOME\Documents\TheFeature"
```

```powershell
claude plugin install thefeature@thefeature
```

## Usar
En una sesión nueva: `/thefeature:crear-proyecto <tu requerimiento>`

Para cambiar un proyecto ya creado: `/thefeature:agregar-cambio <cambio>`

Para seguir uno que quedó a medias: `/thefeature:agregar-cambio sigue donde quedó`. El avance está en `docs/PLAN.md`.

Para publicarlo en Cloudflare: `/thefeature:publicar`

`/thefeature:revisar-antes-de-publicar` ejecuta el recorrido y las pruebas, congela el código y lanza las revisiones en paralelo. Agrupa las correcciones y vuelve a revisar solo lo afectado (máximo dos tandas). En prototipos y aplicaciones, UX conserva las notas de lo que no cambió.

El flujo está en [docs/FLUJO.md](docs/FLUJO.md).

## Probar el plugin

```powershell
node --test
```

Al cambiar una skill o un agente, además los casos de `evals/` (gastan cupo de Claude):

```powershell
claude plugin eval . --scaffold --allow-tools Write Edit --ablation none -j 5 --no-publish
```

## Panel en internet
Protegido con contraseña (secreto `PANEL_CLAVE`, mínimo 12 caracteres). No se actualiza solo; para publicar los datos nuevos, desde la carpeta de TheFeature:

```powershell
node panel/generar.mjs; npx wrangler deploy -c panel/wrangler.toml
```
