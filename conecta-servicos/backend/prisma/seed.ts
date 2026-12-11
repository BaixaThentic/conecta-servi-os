import { PrismaClient } from "@prisma/client";
const prisma = new PrismaClient();

async function main() {
  const categories = ["Diarista", "Pedreiro", "Pintor", "Eletricista", "Cuidador", "Montador de móveis", "Manutenção/reparos", "Encanador"];
    // Bairros de Patos-PB levantados em fontes públicas (sites de CEP, lei e edital da prefeitura); revisar com a equipe
  const neighborhoods = [
    "Alto da Tubiba", "Ana Leite", "Bela Vista", "Belo Horizonte", "Bivar Olinto", "Brasília", "Centro",
    "Estados", "Jardim Assunção", "Jardim Europa", "Jardim Magnólia", "Jatobá", "Liberdade", "Maternidade",
    "Monte Castelo", "Morada do Sol", "Morro", "Noé Trajano", "Nova Conquista", "Novo Horizonte", "Salgadinho",
    "Santa Cecília", "Santo Antônio", "São Sebastião", "Sete Casas", "Vila Cavalcante", "Vila Mariana", "Vitória",
  ];
  for (const name of categories) await prisma.category.upsert({ where: { name }, update: {}, create: { name } });
  for (const name of neighborhoods) await prisma.neighborhood.upsert({ where: { name }, update: {}, create: { name } });
  if ((await prisma.safetyTip.count()) === 0) {
    await prisma.safetyTip.createMany({
      data: [
        { title: "Combine tudo pelo app", body: "Registre serviço, valor, data e horário antes de começar." },
        { title: "Avise alguém", body: "Informe um familiar sobre quem vai ao local e em que horário." },
        { title: "Confira o perfil", body: "Veja avaliações e fotos de trabalhos anteriores antes de contratar." },
      ],
    });
  }
}
main().finally(() => prisma.$disconnect());
