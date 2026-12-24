# TheFeature

Plugin de Claude Code: entra un requerimiento, sale un proyecto probado, revisado y documentado.

## Requisitos
Claude Code, el plugin `codex` (openai/codex-plugin-cc), Git, Node y GitHub CLI (`gh`) con la sesión iniciada.

## Instalar

```powershell
claude plugin marketplace add "$HOME\Documents\TheFeature"
```

```powershell
claude plugin install thefeature@thefeature
```

## Usar
En una sesión nueva: `/thefeature:nuevo-proyecto <tu requerimiento>`

Para cambiar un proyecto ya creado: `/thefeature:iterar-proyecto <cambio>`

Para publicarlo en Cloudflare: `/thefeature:desplegar`

El flujo está en [docs/FLUJO.md](docs/FLUJO.md).

## Panel en internet
Protegido con contraseña (secreto `PANEL_CLAVE`, mínimo 12 caracteres). No se actualiza solo; para publicar los datos nuevos, desde la carpeta de TheFeature:

```powershell
node panel/generar.mjs; npx wrangler deploy -c panel/wrangler.toml
```
