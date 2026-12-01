# Saci IA
O diretório mascote contém a ilustração original aprovada em PNG transparente. Os diretórios silhueta, contorno e tracejado contêm as versões para a interface. Em cada um, escolha fundo-claro ou fundo-escuro conforme a cor da página.

## Carregamento
Copie carregando.svg para a pasta pública do projeto e insira-o como imagem. O SVG reproduz o giro de fumaça e o salto em loop de 1,2 s. Ele assume uma pose fixa quando o visitante prefere movimento reduzido. Remova o indicador quando a ação terminar.

```html
<div role="status" aria-label="Carregando">
  <img src="/assets/saci/carregando.svg" width="80" height="80" alt="">
</div>
```

## Arquivos de cada tema
- carregando.svg — animação vetorial independente.
- carregando.png — PNG animado (APNG), 256 × 256 px.
- saci.svg e saci.png — pose do salto, em vetor e PNG de 512 × 512 px.
- quadros/01 a 24 — poses individuais em SVG e PNG transparente de 256 × 256 px. Reproduza em ordem por 50 ms cada (20 fps). Todos compartilham a mesma prancheta e o mesmo ponto de apoio.
