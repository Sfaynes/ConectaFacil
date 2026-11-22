# Codigo do MVP

## Arquitetura atual

- Frontend web responsivo em HTML, CSS e JavaScript.
- API local em FastAPI para sugerir aparelhos/modelos por busca vetorial na tela inicial.
- SQLite armazena o catalogo demonstrativo e o indice vetorial local (`sqlite-vec`).
- Busca atual por n-gramas de caracteres, sem modelo neural, servico remoto ou chave de API.
- Base de conhecimento local em `frontend/knowledge-base.js` com tarefas iniciais para celulares e fontes oficiais.
- A opção `Outro` permite escolher categorias adicionais e consultar listas demonstrativas de marcas e linhas/modelos; essas listas não representam um catálogo completo nem alteram o catálogo pesquisável do backend.
- A tela de ajuda mantém sempre as três opções: passo a passo, busca de vídeos e criação de vídeo ilustrado. Para pedidos livres, o passo a passo e o vídeo usam um roteiro genérico e cauteloso ligado ao pedido; a busca online inclui categoria, marca e modelo.
- As sugestões são uma curadoria de tópicos encontrados em páginas oficiais de suporte, não um ranking estatístico de uso. As escolhas feitas neste navegador podem personalizar a ordem das tarefas cadastradas.
- Os roteiros são fixos e revisados; não há geração por IA nesta etapa.
- O backend tambem serve o frontend na mesma origem; nao e necessario configurar CORS.
- A foto do aparelho continua sendo apenas uma pre-visualizacao local, sem envio ou reconhecimento por IA.

Esta e uma base tecnica academica, ainda sem hospedagem publica ou integracao com catalogo externo. O catalogo atual e pequeno e demonstrativo; nao representa cobertura de mercado.

## Fontes para sugestões por categoria

As fontes ajudam a selecionar temas de suporte para o MVP; nenhuma delas fornece estatísticas comparáveis de popularidade por categoria ou modelo. As opções devem ser tratadas como sugestões editoriais, não como os problemas mais reportados:

- Celular: [Google Android - Wi-Fi](https://support.google.com/android/answer/9075847?hl=pt-BR), [Apple iPhone - internet](https://support.apple.com/pt-br/guide/iphone/iphd1cf4268/ios) e [Apple iPhone - brilho](https://support.apple.com/pt-br/guide/iphone/iph60ba71065/ios).
- TV: [Samsung - suporte para TV](https://www.samsung.com/br/support/category/tv-audio-video/television/) e [Samsung - instalar aplicativos](https://www.samsung.com/br/support/tv-audio-video/como-instalar-e-gerenciar-aplicativos-baixados-na-sua-tv-samsung/).
- Geladeira: [Brastemp - geladeira inteligente](https://www.brastemp.com.br/experience/tech/como-usar-a-geladeira-inteligente-brastemp) e [Samsung - suporte para refrigeradores](https://www.samsung.com/br/support/category/home-appliances/refrigerator/).
- Micro-ondas: [Brastemp - ajustar o relógio](https://www.brastemp.com.br/atendimento/perguntas-frequentes/como-faco-para-ajustar-o-relogio-do-micro-ondas).
- Máquina de lavar: [Consul - perguntas frequentes sobre lavadoras](https://www.consul.com.br/atendimento/perguntas-frequentes/lavadora).
- Ar-condicionado: [Samsung - suporte e dicas para ar-condicionado](https://www.samsung.com/br/support/category/home-appliances/air-conditioning/).
- Notebook: [Microsoft - conectar ao Wi-Fi durante a configuração](https://support.microsoft.com/en-us/windows/experience/connectivity-networking/get-connected-when-setting-up-your-windows-device) e [Microsoft - conforto visual](https://support.microsoft.com/pt-br/accessibility/windows/magnifier/appendix-d-set-up-your-device-for-screen-comfort).
- Tablet: [Apple iPad - guia do usuário](https://support.apple.com/pt-br/guide/ipad/-ipad997d972d/ipados).
- Roteador: [TP-Link - configurar uma rede Wi-Fi](https://www.tp-link.com/br/support/faq/635/).
- Impressora: [HP - conectar a impressora ao Wi-Fi](https://www.hp.com/br-pt/tech-takes/impressoras/guias-passo-a-passo/como-conectar-a-sua-impressora-ao-wi-fi.html).
- Outro tipo: sugestões genéricas para ajudar a encontrar um tutorial específico do aparelho.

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
- Os dados do catalogo local sao demonstrativos. O TechAPI e uma fonte candidata para celulares e outras categorias, com dados sob CC BY-SA 4.0, atribuicao obrigatoria e share-alike. Nenhum dado desse servico foi importado ainda.
- A busca vetorial ajuda na proximidade textual, nao equivale a busca semantica por embeddings neurais.
- O reconhecimento de voz depende dos recursos do navegador; a digitacao continua disponivel. A sintese de voz tambem varia conforme o navegador.
- A foto nao e transmitida nem analisada. Identificacao por imagem permanece no roadmap.
- A busca de videos abre o YouTube diretamente, sem YouTube Data API ou suas cotas.
- O video ilustrado continua sendo montado no navegador, sem filmagem real do aparelho nem narracao gravada.
