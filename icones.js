// Pictogramas e grupos de categorias.
// O app escolhe o desenho pelo nome do item (sem acentos, minúsculo). A primeira regra que combinar vence.

export const GRUPOS=[
  {id:'docs',nome:'Documentos e dinheiro',ico:'🪪',cor:'#5b6cff'},
  {id:'roupas',nome:'Roupas',ico:'👕',cor:'#2f8cff'},
  {id:'calcados',nome:'Calçados e acessórios',ico:'👟',cor:'#7a5cff'},
  {id:'higiene',nome:'Higiene e beleza',ico:'🧴',cor:'#00a3a3'},
  {id:'saude',nome:'Remédios e saúde',ico:'💊',cor:'#e5484d'},
  {id:'bebe',nome:'Bebê e alimentação',ico:'🍼',cor:'#f08c00'},
  {id:'brinq',nome:'Brinquedos e lazer',ico:'🧸',cor:'#e8590c'},
  {id:'eletr',nome:'Eletrônicos',ico:'🔌',cor:'#3b5bdb'},
  {id:'objetos',nome:'Objetos úteis',ico:'🧰',cor:'#6b7280'},
  {id:'viagem',nome:'Durante a viagem',ico:'🚗',cor:'#0ca678'},
  {id:'casa',nome:'Antes de sair de casa',ico:'🏠',cor:'#868e96'},
];

const norm=s=>String(s).toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g,'');

// Categoria escrita na lista -> grupo
const CAT=[
  [/document|dinheiro|informac/,'docs'],[/roupa|vestuar/,'roupas'],[/calcad|bolsa|acessor/,'calcados'],
  [/higien|beleza|cuidado/,'higiene'],[/remed|saude/,'saude'],[/fralda|mamadeira|alimenta|utensil/,'bebe'],
  [/brinq|lazer/,'brinq'],[/eletr/,'eletr'],[/objeto|equipa/,'objetos'],[/durante|viagem/,'viagem'],[/antes|sair|casa/,'casa'],
];
// Itens que vão para outro grupo, qualquer que seja a categoria escrita
const MOVE=[
  [/^(tenis|sapat|sandal|havaian|mocassim|bota|rasteira|chapeu|bone|oculos de sol|oculos escuros|cinto|bolsa|mochila|brinco|biju|lacos)/,['roupas'],'calcados'],
  [/fralda|mamadeira|chupeta|babador/,['roupas','higiene'],'bebe'],
  [/celular|carregador|tablet|notebook|camera|maquina fotografica|smartwatch|adaptador|power bank|pau de selfie|monopod/,['objetos'],'eletr'],
];
export function grupoDe(cat,nome){
  const c=norm(cat),n=norm(nome);
  let g=(CAT.find(([r])=>r.test(c))||[0,'objetos'])[1];
  for(const [r,de,para] of MOVE)if(de.includes(g)&&r.test(n))g=para;
  return g;
}

const ICO=[
  // casa e tarefas
  [/gas do fogao|desligar o gas/,'🔥'],[/torneira|registro/,'🚰'],[/janela/,'🪟'],[/pilha|desligar eletronico/,'🔋'],
  [/internet|alarme/,'📹'],[/olho magico/,'🚪'],[/geladeira|perecive|mantimento/,'🧊'],[/lixo/,'🗑️'],[/planta/,'🪴'],
  [/detefon/,'🪰'],[/escola|curso/,'🏫'],[/lista de compras/,'📝'],[/baixar video/,'⬇️'],[/identificacao na mala|^tag /,'🏷️'],
  // documentos
  [/passaporte|visto/,'🛂'],[/vacina|caderneta/,'💉'],[/identidade|\brg\b|cnh|documento|certidao/,'🪪'],
  [/passage|bilhete|voucher|comprovante|seguro/,'🎫'],[/cartao|cartoes/,'💳'],[/dinheiro|moeda|cambio/,'💵'],
  [/mapa|guia|dicionario/,'🗺️'],[/telefone|emergencia/,'☎️'],
  // bebê
  [/fralda de boca|fraldinha/,'🧣'],[/fralda/,'🧷'],[/mamadeira|leite|chupeta|mordedor|babador/,'🍼'],[/carrinho|canguru/,'👶'],
  // óculos e afins (antes de roupas)
  [/oculos de sol|oculos escuros/,'🕶️'],[/oculos|snorkel|mergulho/,'🤿'],
  // roupas
  [/meia/,'🧦'],[/cueca|calcinha|sutia/,'🩲'],[/biquini|roupas? de praia|sunga|saida de praia|roupa de banho/,'👙'],
  [/roupa de malhar|esportiv/,'🎽'],[/pijama|moletom/,'🛌'],[/vestido/,'👗'],[/macacao|casaco|jaqueta|japona|sobretudo|agasalho/,'🧥'],
  [/echarpe/,'🧣'],[/luva/,'🧤'],[/calca|legging|capri/,'👖'],[/bermuda|short/,'🩳'],[/camis|blusa|regata|bod(y|ies)/,'👕'],
  [/mascara/,'😷'],[/cinto/,'👔'],
  // calçados e acessórios
  [/havaian|sandalia de praia|chinelo/,'🩴'],[/tenis|sapatinho/,'👟'],[/bota/,'👢'],[/salto|sandalia alta/,'👠'],
  [/sapato|mocassim|sapatilha|rasteira|sandalia/,'👞'],[/chapeu|bone|gorro/,'🧢'],[/mochila/,'🎒'],[/bolsa/,'👜'],
  [/brinco|biju|pulseira|relogio/,'💍'],[/laco|xuxinha|tiara|piranha|liga de cabelo|faixa/,'🎀'],
  // higiene e beleza
  [/protetor de vaso|redutor de assento/,'🚽'],[/escova de dente|creme dental|cepacol|fio dental|bucal|^escova, creme/,'🪥'],
  [/escova de cabelo|pente/,'🪮'],[/repelente/,'🦟'],[/protetor solar|filtro solar|bronzeador/,'🧴'],
  [/perfume|desodorante/,'🌸'],[/shampoo|condicionador|sabonete|espuminha/,'🧼'],[/toalha/,'🛁'],
  [/maquiagem|batom|rimel|delineador|sombra|po compacto|pincei/,'💄'],[/secador|chapinha/,'💇'],
  [/barbear|lamina|raspador/,'🪒'],[/cotonete|algodao|lenco/,'🧻'],[/tesoura de unha/,'💅'],[/touca/,'🚿'],
  [/hidratante|creme|pomada/,'🧴'],
  // saúde
  [/termometro/,'🌡️'],[/soro|seringa/,'💧'],[/porta-comprimido/,'💊'],
  // comida
  [/colher|garf|prato/,'🍴'],[/suco/,'🧃'],[/garrafa|^agua$/,'🚰'],[/biscoito|lanche|papinha/,'🍪'],[/guardanapo/,'🧻'],
  [/cadeirinha/,'🪑'],[/pano|limpador/,'🧽'],
  // brinquedos e lazer
  [/bola/,'🏐'],[/boia|piscina/,'🛟'],[/baldinho/,'🪣'],[/guarda-sol|canga/,'⛱️'],[/livro|kindle|revista/,'📚'],
  [/sereia|brinquedo|naninha/,'🧸'],[/tapete/,'🧩'],
  // eletrônicos
  [/carregador|cabo|power bank|adaptador|tomada/,'🔌'],[/celular|chip|roaming/,'📱'],[/tablet|notebook/,'💻'],
  [/camera|maquina fotografica|bateria/,'📷'],[/fone|pescoceira/,'🎧'],[/smartwatch/,'⌚'],[/selfie|monopod/,'🤳'],[/suporte/,'📲'],
  // objetos
  [/cadeado|chave/,'🔑'],[/balanca/,'⚖️'],[/fita|super bonder|silver tape/,'🧰'],[/tesoura|estilete/,'✂️'],
  [/costura|agulha/,'🪡'],[/sacola|saco plastico/,'🛍️'],[/caneta/,'🖊️'],[/lanterna/,'🔦'],
  [/sombrinha|capa de chuva/,'☂️'],[/travesseiro|apoio de pescoco|manta/,'🛏️'],[/extensor de cinto/,'🚗'],
];
export function iconeDe(nome,grupo){
  const n=norm(nome);
  const r=ICO.find(([re])=>re.test(n));
  return r?r[1]:(GRUPOS.find(g=>g.id===grupo)||GRUPOS[8]).ico;
}
