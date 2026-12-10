# Meu Financeiro

Controle financeiro pessoal e familiar. HTML + CSS + JavaScript puro, dados no LocalStorage, Chart.js e Lucide via CDN. Funciona como PWA.

## Como usar
1. Hospede a pasta (GitHub Pages, Netlify ou `python3 -m http.server`) e abra no navegador. O service worker exige `https` ou `localhost`.
2. No celular: menu do navegador > "Adicionar à tela inicial".
3. O app inicia com dados de exemplo (marcados). Remova-os pelo aviso amarelo ou em Backup.
4. Faça backup (JSON) com frequência: os dados ficam só neste navegador.

## Regras financeiras
- Compra no cartão = despesa na data da compra. Pagar a fatura só baixa o saldo da conta (não vira nova despesa).
- Parcelas: uma despesa por mês, com "parcela atual / faltam". A fatura é definida pelo dia de fechamento do cartão.
- Transferências não são receita nem despesa.
- Recorrência: "Repetir mensalmente" ao lançar cria os lançamentos futuros de uma vez (sem duplicar).

## Limitações desta versão
Calendário financeiro, recorrências semanais/anuais e módulos em arquivos separados (`js/*.js`) ainda não foram feitos: a lógica está toda em `js/app.js`.
