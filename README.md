# Codigo do MVP

## Arquitetura atual

- Frontend web responsivo em HTML, CSS e JavaScript.
- API local em FastAPI para sugerir celulares e aplicativos de streaming pela busca vetorial.
- SQLite armazena o catalogo demonstrativo e o indice vetorial local (`sqlite-vec`).
- Busca atual por n-gramas de caracteres, sem modelo neural, servico remoto ou chave de API.
- As categorias disponíveis sao `Celular` e `Filmes e séries`; esta ultima permite escolher serviços como Netflix, Globoplay, Prime Video, Max, Disney+ e YouTube.
- Celulares usam selecao guiada de marca/modelo; para streaming, seleciona-se o aplicativo, sem pedir modelo de aparelho. A opção "Outro aplicativo" permite informar um serviço que não esteja na lista.
- Os cartoes de sugestao usam simbolos locais com cores por marca, sem carregar imagens de terceiros.
- A base de conhecimento local em `frontend/knowledge-base.js` oferece tarefas iniciais para celulares. Para streaming, as sugestoes sao gerais e nao representam suporte oficial especifico de cada servico.
- A tela de ajuda mantém sempre as três opções: passo a passo, busca de vídeos e criação de vídeo ilustrado. Para pedidos livres, o passo a passo e o vídeo usam um roteiro genérico e cauteloso ligado ao pedido; a busca online inclui categoria, marca e modelo ou aplicativo.
- As sugestões são uma curadoria de tópicos encontrados em páginas oficiais de suporte, não um ranking estatístico de uso. As escolhas feitas neste navegador podem personalizar a ordem das tarefas cadastradas.
- Os roteiros são fixos e revisados; não há geração por IA nesta etapa.
- O backend tambem serve o frontend na mesma origem; nao e necessario configurar CORS.
- A foto do celular continua sendo apenas uma pre-visualizacao local, sem envio ou reconhecimento por IA.

Esta e uma base tecnica academica com deploy automatizado no Azure e sem integracao com catalogo externo. O catalogo atual e pequeno e demonstrativo; nao representa cobertura de mercado.

## Fontes e limites das orientações

As fontes ajudam a selecionar temas de suporte para o MVP; nenhuma delas fornece estatísticas comparáveis de popularidade por categoria ou modelo. As opções devem ser tratadas como sugestões editoriais, não como os problemas mais reportados:

- Celular: [Google Android - Wi-Fi](https://support.google.com/android/answer/9075847?hl=pt-BR), [Apple iPhone - internet](https://support.apple.com/pt-br/guide/iphone/iphd1cf4268/ios) e [Apple iPhone - brilho](https://support.apple.com/pt-br/guide/iphone/iph60ba71065/ios).
- Aplicativos de streaming: as sugestoes de abrir o aplicativo, encontrar um titulo e ajustar legendas sao genericas; devem ser validadas e complementadas com fontes oficiais antes de afirmar suporte especifico a cada servico.

## Executar localmente

No PowerShell, a partir da raiz do projeto:

```powershell
Set-Location .\Codigo\backend
python -m venv .venv
.\.venv\Scripts\Activate.ps1
python -m pip install -r requirements.txt
python -m uvicorn conectafacil_api.main:app --reload --host 127.0.0.1 --port 8000
```

Abra `http://127.0.0.1:8000/`. A documentacao interativa da API fica em `http://127.0.0.1:8000/docs`. Os detalhes da API, dos testes e das limitacoes estao em [backend/README.md](./backend/README.md).

## Custos, dados e limites

- A execucao local nao exige conta, servico hospedado ou chamada de API paga. O custo financeiro do servico e R$ 0; a maquina local ainda consome recursos e os pacotes precisam ser baixados.
- Os dados do catalogo local sao demonstrativos. O TechAPI e uma fonte candidata para ampliar o catalogo de celulares, com dados sob CC BY-SA 4.0, atribuicao obrigatoria e share-alike. Nenhum dado desse servico foi importado ainda.
- A busca vetorial ajuda na proximidade textual, nao equivale a busca semantica por embeddings neurais.
- O reconhecimento de voz depende dos recursos do navegador; a digitacao continua disponivel. A sintese de voz tambem varia conforme o navegador.
- A foto nao e transmitida nem analisada. Identificacao por imagem permanece no roadmap.
- Ao confirmar marca e modelo, aparelhos ainda ausentes são adicionados ao catálogo compartilhado da instância e identificados como não verificados. Não informe dados pessoais nesses campos. O catálogo local e o do Azure são bancos independentes.
- Pedidos livres de configuração são guardados no `localStorage` do navegador, vinculados ao aparelho, e aparecem como sugestões nesse navegador. O botão “Nova consulta” limpa a seleção e o vídeo atuais, mas mantém essas sugestões e não limpa o cache geral do navegador.
- A busca de videos abre o YouTube diretamente, sem YouTube Data API ou suas cotas.
- O video ilustrado continua sendo montado no navegador, sem filmagem real do aparelho nem narracao gravada.
- O vídeo inclui telas esquemáticas desenhadas no navegador; são ilustrações, não capturas reais, e a interface pode variar. Os desenhos para tarefas livres são genéricos e não demonstram uma tela específica do aparelho. Para **iPhone 17 → Baixar um aplicativo**, cinco cenas usam um roteiro fixo baseado no [suporte da Apple](https://support.apple.com/pt-br/102590).
