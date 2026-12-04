import { expect, test } from "@playwright/test";

const card = (page: import("@playwright/test").Page, name: string) =>
  page.getByRole("button", { name, exact: true });

test("explorer: advancing the current period approves earlier courses instead of pushing the date", async ({
  page,
}) => {
  await page.goto("/grades");
  const kpi = page.getByRole("region", { name: "Resumo da trajetória" });
  await page.getByLabel("Ingresso (opcional)").fill("2025.2");
  await expect(kpi).toContainText("8 sem.");
  await expect(kpi).toContainText("2029.1");

  // No 5º período as obrigatórias dos quatro primeiros já foram cursadas:
  // faltam menos semestres e a conclusão continua no prazo (2029.1).
  await page.getByLabel("Período atual").selectOption("5");
  await expect(kpi).toContainText("4 sem.");
  await expect(kpi).toContainText("2029.1");
  await expect(kpi).toContainText("aprovadas até o 4º");
  await expect(card(page, "Introdução à Programação")).toHaveAttribute(
    "data-status",
    "simulated",
  );
  await expect(
    page.getByRole("button", { name: /Limpar simulação \(0\)/ }),
  ).toBeDisabled();

  // Uma aprovação do estudante soma às assumidas; limpar remove só a dele.
  await card(page, "Administração Contemporânea").click();
  await page.getByRole("button", { name: "Simular aprovação" }).click();
  await expect(
    page.getByRole("button", { name: /Limpar simulação \(1\)/ }),
  ).toBeEnabled();
  await page.getByRole("button", { name: /Limpar simulação/ }).click();
  await expect(
    page.getByRole("button", { name: /Limpar simulação \(0\)/ }),
  ).toBeDisabled();
  await expect(card(page, "Introdução à Programação")).toHaveAttribute(
    "data-status",
    "simulated",
  );

  // Voltar ao 1º período desfaz o que o período tinha assumido.
  await page.getByLabel("Período atual").selectOption("1");
  await expect(kpi).toContainText("8 sem.");
  await expect(kpi).not.toContainText("aprovadas até");
  await expect(card(page, "Introdução à Programação")).toHaveAttribute(
    "data-status",
    "available",
  );
});

test("explorer: switching course starts again from the 1st period", async ({
  page,
}) => {
  await page.goto("/grades");
  await page.getByLabel("Período atual").selectOption("5");
  await page
    .getByRole("group", { name: "Curso" })
    .getByRole("button", { name: /CC · Ciência da Computação/ })
    .click();
  await expect(page).toHaveURL(/matriz=CC-2024/);
  await expect(page.getByLabel("Período atual")).toHaveValue("1");
  await expect(
    page.getByRole("region", { name: "Resumo da trajetória" }),
  ).not.toContainText("aprovadas até");
});
