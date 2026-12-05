"""Curated generic topics that can be sent to the language model."""

TOGGLE_ACTIONS = ("Configurar", "Ativar", "Desativar")
STREAMING_TOGGLE_ACTIONS = ("Configurar", "Ativar", "Desativar", "Encontrar", "Consultar")

CELLULAR_GROUPS = (
    ("eSIM no celular", ("Configurar", "Ativar", "Desativar", "Remover", "Consultar"), ("esim", "e sim", "chip virtual")),
    ("chip físico no celular", ("Configurar", "Ativar", "Desativar", "Remover", "Consultar"), ("chip", "cartao sim")),
    ("dados móveis no celular", TOGGLE_ACTIONS, ("dados moveis", "internet movel")),
    ("rede móvel no celular", TOGGLE_ACTIONS, ("rede movel", "redes moveis", "rede celular")),
    ("Wi-Fi no celular", ("Configurar", "Ativar", "Desativar", "Conectar", "Consultar"), ("wifi", "wi fi", "rede sem fio")),
    ("Bluetooth no celular", ("Configurar", "Ativar", "Desativar", "Conectar", "Consultar"), ("bluetooth",)),
    ("ponto de acesso do celular", TOGGLE_ACTIONS, ("ponto de acesso", "hotspot", "roteador do celular")),
    ("modo avião no celular", TOGGLE_ACTIONS, ("modo aviao",)),
    ("economia de bateria", TOGGLE_ACTIONS, ("economia de bateria", "economia de energia")),
    ("brilho da tela do celular", ("Configurar", "Aumentar", "Diminuir", "Encontrar", "Consultar"), ("brilho",)),
    ("brilho automático no celular", TOGGLE_ACTIONS, ("brilho automatico",)),
    ("tamanho das letras no celular", ("Configurar", "Aumentar", "Diminuir", "Encontrar", "Consultar"), ("tamanho das letras", "tamanho da fonte", "letras", "fonte")),
    ("zoom da tela do celular", ("Configurar", "Ativar", "Desativar", "Aumentar", "Diminuir"), ("zoom", "ampliacao")),
    ("modo escuro no celular", TOGGLE_ACTIONS, ("modo escuro", "tema escuro")),
    ("rotação da tela do celular", TOGGLE_ACTIONS, ("rotacao", "girar tela")),
    ("acessibilidade no celular", TOGGLE_ACTIONS, ("acessibilidade",)),
    ("leitor de tela no celular", TOGGLE_ACTIONS, ("leitor de tela", "talkback", "voiceover")),
    ("legendas no celular", TOGGLE_ACTIONS, ("legenda", "legendas")),
    ("notificações no celular", TOGGLE_ACTIONS, ("notificacao", "notificacoes")),
    ("modo não perturbe no celular", TOGGLE_ACTIONS, ("nao perturbe",)),
    ("modo silencioso no celular", TOGGLE_ACTIONS, ("modo silencioso", "silencioso")),
    ("volume do celular", ("Configurar", "Ajustar o", "Aumentar", "Diminuir", "Silenciar"), ("volume",)),
    ("toque do celular", ("Configurar", "Alterar", "Ativar", "Desativar", "Consultar"), ("toque",)),
    ("vibração do celular", TOGGLE_ACTIONS, ("vibracao", "vibrar")),
    ("microfone no celular", TOGGLE_ACTIONS, ("microfone",)),
    ("câmera do celular", ("Configurar", "Abrir", "Ativar", "Desativar", "Consultar"), ("camera",)),
    ("localização no celular", TOGGLE_ACTIONS, ("localizacao", "gps")),
    ("NFC no celular", TOGGLE_ACTIONS, ("nfc",)),
    ("idioma do celular", ("Configurar", "Alterar", "Encontrar", "Consultar", "Restaurar"), ("idioma", "linguagem")),
    ("data e hora no celular", ("Configurar", "Alterar", "Ativar", "Desativar", "Consultar"), ("data e hora", "horario")),
    ("teclado no celular", ("Configurar", "Alterar", "Ativar", "Desativar", "Consultar"), ("teclado",)),
    ("correção automática no celular", TOGGLE_ACTIONS, ("correcao automatica", "corretor")),
    ("bloqueio da tela do celular", ("Configurar", "Alterar", "Ativar", "Desativar", "Consultar"), ("bloqueio da tela", "tela de bloqueio")),
    ("papel de parede do celular", ("Configurar", "Alterar", "Encontrar", "Consultar", "Restaurar"), ("papel de parede",)),
    ("armazenamento do celular", ("Configurar", "Consultar", "Encontrar", "Liberar", "Verificar"), ("armazenamento", "espaco no celular")),
    ("backup do celular", TOGGLE_ACTIONS, ("backup", "copia de seguranca")),
    ("atualizações do celular", ("Configurar", "Ativar", "Desativar", "Consultar", "Verificar"), ("atualizacao do celular", "atualizacoes", "sistema do celular")),
    ("aplicativo", ("Configurar", "Atualizar", "Instalar", "Remover", "Abrir"), ("aplicativo", "aplicativos", "app", "apps")),
    ("permissões de aplicativos no celular", ("Configurar", "Alterar", "Ativar", "Desativar", "Consultar"), ("permissoes", "permissao")),
    ("chamadas no celular", ("Configurar", "Ativar", "Desativar", "Encontrar", "Consultar"), ("chamada", "chamadas", "ligacoes")),
    ("porcentagem da bateria no celular", TOGGLE_ACTIONS, ("porcentagem da bateria", "porcentagem de bateria", "percentual da bateria")),
    ("tempo limite da tela do celular", ("Configurar", "Alterar", "Consultar"), ("tempo limite da tela", "tempo para apagar a tela")),
    ("rede 5G no celular", TOGGLE_ACTIONS, ("5g",)),
    ("roaming de dados no celular", TOGGLE_ACTIONS, ("roaming", "dados em roaming")),
    ("chamadas por Wi-Fi no celular", TOGGLE_ACTIONS, ("chamadas por wi fi", "chamada por wi fi", "ligacoes por wi fi")),
    ("dois chips no celular", TOGGLE_ACTIONS, ("dois chips", "dual sim")),
    ("desbloqueio por impressão digital no celular", TOGGLE_ACTIONS, ("impressao digital", "digital")),
    ("desbloqueio por reconhecimento facial no celular", TOGGLE_ACTIONS, ("reconhecimento facial", "face id")),
    ("bloqueio de chamadas indesejadas no celular", TOGGLE_ACTIONS, ("bloqueio de chamadas", "chamadas indesejadas", "ligacoes indesejadas")),
    ("encaminhamento de chamadas no celular", TOGGLE_ACTIONS, ("encaminhamento de chamadas", "desvio de chamadas")),
    ("lanterna do celular", TOGGLE_ACTIONS, ("lanterna",)),
    ("atualização automática de aplicativos no celular", TOGGLE_ACTIONS, ("atualizacao automatica de aplicativos", "atualizacao automatica de apps")),
    ("senhas salvas no celular", ("Configurar", "Consultar", "Remover"), ("senhas salvas", "senhas guardadas")),
    ("PIN do chip no celular", ("Configurar",), ("pin do chip", "pin do sim")),
)

STREAMING_GROUPS = (
    ("legendas no aplicativo de vídeos", STREAMING_TOGGLE_ACTIONS, ("legenda", "legendas")),
    ("áudio no aplicativo de vídeos", ("Configurar", "Alterar", "Ativar", "Desativar", "Consultar"), ("audio", "som")),
    ("volume no aplicativo de vídeos", ("Configurar", "Ajustar", "Aumentar", "Diminuir", "Silenciar"), ("volume",)),
    ("idioma no aplicativo de vídeos", ("Configurar", "Alterar", "Encontrar", "Consultar", "Restaurar"), ("idioma", "linguagem")),
    ("reprodução no aplicativo de vídeos", ("Configurar", "Ativar", "Desativar", "Pausar", "Reproduzir"), ("reproducao", "video", "videos")),
    ("qualidade do vídeo no aplicativo", ("Configurar", "Alterar", "Aumentar", "Diminuir", "Consultar"), ("qualidade do video", "resolucao")),
    ("downloads no aplicativo de vídeos", ("Configurar", "Ativar", "Desativar", "Consultar"), ("download", "downloads")),
    ("controle parental no aplicativo de vídeos", ("Configurar", "Ativar", "Desativar", "Encontrar"), ("controle parental", "classificacao etaria")),
    ("notificações no aplicativo de vídeos", ("Configurar", "Ativar", "Desativar", "Consultar"), ("notificacao", "notificacoes")),
    ("perfil no aplicativo de vídeos", ("Configurar", "Criar", "Selecionar"), ("perfil", "perfis")),
)

STREAMING_EXTRA_TOPICS = (
    "Abrir o aplicativo",
    "Fechar o aplicativo",
    "Encontrar um filme ou série",
    "Reproduzir um filme ou série",
    "Ativar ou ajustar legendas",
)


def build_topics(groups: tuple, extra: tuple[str, ...] = ()) -> tuple[str, ...]:
    return tuple(f"{action} {target}" for target, actions, _ in groups for action in actions) + extra


SAFE_TOPICS = {
    "Celular": build_topics(CELLULAR_GROUPS),
    "Streaming": build_topics(STREAMING_GROUPS, STREAMING_EXTRA_TOPICS),
}
