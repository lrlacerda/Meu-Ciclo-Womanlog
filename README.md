# Meu Ciclo

Calendário menstrual e de fertilidade, feito como app web instalável (PWA).
**Sem anúncios, sem conta e sem rastreamento**: todos os registros ficam no próprio aparelho.

**Demo online:** https://meu-ciclo-liard.vercel.app (abra no celular e use "Adicionar à tela inicial")

<p align="center">
  <img src="docs/screenshots/01-inicio.png" width="23%" alt="Tela inicial com o dia do ciclo e a previsão" />
  <img src="docs/screenshots/02-calendario.png" width="23%" alt="Calendário em blocos com ícones do que foi registrado" />
  <img src="docs/screenshots/03-visao.png" width="23%" alt="Visão com gráficos e lista de ciclos" />
  <img src="docs/screenshots/04-ajustes.png" width="23%" alt="Ajustes: perfis, paletas, unidades, PIN e backup" />
</p>

*Os dados das imagens são fictícios.*

> Projeto pessoal, inspirado em apps de acompanhamento de ciclo como o WomanLog.
> Não tem relação com eles e não usa nenhum código, ícone ou imagem de terceiros: o visual e os ícones foram desenhados para este app.

## O que o app faz

| Área | Recursos |
|---|---|
| **Início** | Dia do ciclo, contagem para a próxima menstruação, aviso de atraso, chance de gravidez do dia (de 1 a 4 pétalas) e lembretes do dia |
| **Calendário** | Visões de mês (em blocos, com o dia do ciclo), rolagem contínua, 3 meses e ano. Mostra a menstruação com degradê por intensidade, dias previstos, flores de fertilidade e ovulação, fases da lua e **os ícones do que foi registrado** no dia (sexo, medicamento, corrimento, sintomas e humores) |
| **Registro do dia** | Fluxo, sintomas (com busca e ícone), humor, muco cervical, testes de ovulação e gravidez, sexo, **medicamentos** e pílula, peso, altura, cintura, temperatura, pressão arterial, consulta e notas |
| **Previsão** | Modo padrão (duração constante) e avançado (média dos últimos 12 meses, a partir de 3 ciclos), com opção de ignorar ciclos muito longos |
| **Visão** | Gráficos (ciclos, menstruação, peso, temperatura, cintura, pressão), lista de ciclos editável e relatório para o médico (últimos 12 meses, para imprimir ou copiar) |
| **Modos** | Padrão, simples (só o essencial), gravidez e menopausa |
| **Gravidez** | Semanas e dias, trimestre, data provável, contador de movimentos do bebê e cronômetro de contrações (aviso pela regra 5-1-1) |
| **Lembretes** | Pílula, multivitamínico, adesivo, anel, autoexame, ovulação, pesagem e personalizados; exportação para o calendário do celular (`.ics`) |
| **Ajustes** | Perfis múltiplos, 5 paletas de cor, tema claro/escuro, unidades (kg/lb/st, °C/°F, cm/pol), início da semana, PIN, backup e restauração por arquivo |

## Tecnologias

- React 19 + TypeScript
- Vite 8 e `vite-plugin-pwa` (service worker e manifesto)
- Vitest para os testes da lógica
- Sem backend e sem bibliotecas de interface ou de gráficos: ícones e gráficos são SVG próprios

## Como rodar

Precisa do Node.js 20 ou mais novo.

```bash
npm install
npm run dev        # http://localhost:5173
npm test           # testes da lógica do ciclo
npm run build      # gera dist/ (PWA instalável)
```

`npm run build:single` gera um único `index.html` autocontido, útil para testar rapidamente ou hospedar como uma página só.

## Instalar no celular

1. Publique a pasta `dist/` em qualquer hospedagem com HTTPS (Netlify, Vercel, GitHub Pages…).
2. Abra o endereço no celular e use "Adicionar à tela inicial".

O PIN e o service worker exigem HTTPS (ou `localhost`).

## Estrutura

```
src/
├── cycle.ts          # previsão, fertilidade em pétalas, estatísticas, edição de menstruações (sem React)
├── storage.ts        # perfis, validação dos dados, migração de formatos antigos, backup
├── units.ts          # conversão de unidades
├── report.ts         # relatório dos últimos 12 meses
├── moon.ts           # fases da lua
├── pregnancy.ts      # gravidez: semanas, data provável, contrações
├── reminders.ts      # regras de lembrete, lembretes do dia, exportação .ics
├── modes.ts          # modos do app
├── palettes.ts       # paletas de cor
├── constants.ts      # listas de sintomas, humores e rótulos
├── components/       # telas e componentes
└── *.test.ts         # testes da lógica
```

A lógica de datas e previsões fica em módulos puros (sem React), e é neles que estão quase todos os testes.

## Dados e privacidade

- Tudo fica no `localStorage` do navegador; nada é enviado a servidores.
- Se os dados do navegador forem limpos, o histórico some. Use **Ajustes > Backup e dados** para exportar um arquivo `.json` (com todos os perfis) e importar depois.
- O PIN fica só neste aparelho e não entra no backup.
- Os dados antigos (formato de um único perfil) são migrados sozinhos ao abrir.

## Limites conhecidos

- **Notificações**: só tocam com o app aberto (limite dos navegadores sem servidor). Para avisos com o app fechado, use a exportação `.ics` e abra o arquivo no celular.
- **Sem conta nem nuvem**: não há sincronização nem compartilhamento entre pessoas. Para trocar de aparelho, use o backup em arquivo.
- As previsões são estimativas e **não substituem orientação médica nem servem como método contraceptivo**.

## Próximos passos possíveis

- Importar o histórico a partir de prints ou de outros apps
- Mais visões do calendário (por exemplo, calendário redondo)
- Gráficos extras e comparação entre ciclos

## Licença

[MIT](LICENSE)
