# API local do ConectaFácil IA

## Stack sem custo de serviço

- **FastAPI** expõe a API e serve o frontend na mesma origem.
- **SQLite** guarda o catálogo local, sem serviço de banco hospedado.
- **sqlite-vec** persiste vetores e realiza busca por proximidade dentro do SQLite.
- O baseline de vetores usa n-gramas de caracteres, determinísticos e processados localmente. Não usa modelo de linguagem, serviço de IA remoto nem chave de API.

O catálogo em `data/catalog_seed.json` é pequeno e demonstrativo e inclui celulares e aplicativos de streaming. Para um aplicativo, o campo de modelo fica vazio. Ao iniciar, a API remove registros e vetores de categorias antigas, como TV, do banco persistente.

## Executar

No PowerShell:

```powershell
Set-Location .\Codigo\backend
python -m venv .venv
.\.venv\Scripts\Activate.ps1
python -m pip install -r requirements.txt
python -m uvicorn conectafacil_api.main:app --reload --host 127.0.0.1 --port 8000
```

O protótipo abre em `http://127.0.0.1:8000/`. A documentação interativa da API fica em `/docs`; os endpoints iniciais são `/api/health` e `/api/devices/suggest?q=...`, que sugere celulares e serviços de streaming.

Defina `CONECTAFACIL_DB_PATH` para mudar o arquivo SQLite. Sem a variável, o banco é criado em `Codigo/backend/data/conectafacil.sqlite3`.

O endpoint `POST /api/devices` adiciona um aparelho informado na seleção ao catálogo da instância e ao índice vetorial. Entradas equivalentes não são duplicadas; novas entradas são identificadas como não verificadas e podem ser sugeridas a outros usuários. Os bancos local e hospedado são independentes. Pedidos livres de configuração são guardados no navegador, não no catálogo compartilhado.

## Roteiro e vídeo por API

O MVP expõe `POST /api/ai/script` para reformular os passos revisados e `POST /api/media/video-plan` para criar o plano das cenas e legendas. A aplicação web usa esses endpoints e monta o arquivo com `canvas`, `captureStream()` e `MediaRecorder`. O arquivo gerado ainda não contém narração.

Para demonstração gratuita com um modelo local, instale o Ollama e configure:

```text
CONECTAFACIL_OLLAMA_URL=http://127.0.0.1:11434/api/chat
CONECTAFACIL_OLLAMA_MODEL=llama3.2
```

Sem o Ollama, o endpoint usa os roteiros revisados já cadastrados. Nenhuma chave comercial ou cobrança por chamada é necessária; o navegador fornece síntese de voz quando disponível.

O exemplo ilustrado de baixar um aplicativo no iPhone 17 usa um roteiro fixo, baseado no [suporte da Apple](https://support.apple.com/pt-br/102590), para que cada cena corresponda à instrução. As telas são desenhos simplificados, não capturas do aparelho. A voz do navegador pode ser ouvida durante a montagem, mas não é gravada no vídeo.

## Busca vetorial e limites

O vetor atual é uma representação lexical por n-gramas, útil para completar nomes e tolerar pequenas variações de digitação. Não é uma incorporação semântica produzida por rede neural e não identifica aparelhos por foto. Um modelo multilíngue local pode ser avaliado numa etapa posterior; pesos e dependências seriam baixados uma vez e exigiriam armazenamento e processamento locais.

A interface só exibe resultados com similaridade lexical igual ou superior a 0,4. Esse corte é heurístico e deve ser recalibrado com consultas representativas; não é uma probabilidade de acerto.

## Fontes abertas candidatas

- [TechAPI](https://github.com/GetTechAPI/TechAPI) publica dados estruturados de aparelhos sem chave de API ou limite de requisições declarado. A licença dos **dados** é CC BY-SA 4.0: atribuir “Data from TechAPI” e compartilhar derivados sob a mesma licença. O código do projeto tem licença MIT. O catálogo lista celulares, tablets, relógios, laptops, monitores e outras categorias; não lista TVs na tabela consultada. A atualização/ingestão para a base local ainda precisa ser definida.
- [manufacture_devices_dataset](https://huggingface.co/datasets/sameerbanchhor/manufacture_devices_dataset) declara licença MIT e 8,51 mil linhas de celulares, mas informa que os dados foram extraídos do PhoneArena. A procedência e os direitos de redistribuição precisam de análise antes de importar.

Catálogo externo não equivale a banco vetorial: primeiro os registros precisam ser normalizados e indexados localmente. Não há integração de geração de embeddings com IA neural nesta versão.
