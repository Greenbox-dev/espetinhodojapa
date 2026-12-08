# Espetinho do Japa

Aplicação de pedidos para retirada, com React, Vite e Supabase.

## Desenvolvimento local

Use Node.js 24 e Bun 1.4.5.

```sh
bun install --frozen-lockfile
cp .env.example .env.local
bun run dev
```

Preencha `.env.local` com a URL do projeto e a chave pública do Supabase (publishable ou anon). O site exibe um aviso de configuração até receber essas duas variáveis.

## GitHub Pages

1. Em **Settings → Pages → Build and deployment**, selecione **GitHub Actions** como origem.
2. Em **Settings → Secrets and variables → Actions → Variables**, configure `VITE_SUPABASE_URL` e `VITE_SUPABASE_PUBLISHABLE_KEY`. Use apenas a chave pública. As duas variáveis ficam visíveis no JavaScript publicado.
3. Envie as alterações para `main` ou execute o workflow **Deploy GitHub Pages** em **Actions**. Alterações nas variáveis exigem um novo build.

O workflow ajusta os links e os arquivos ao subdiretório informado pelo GitHub Pages. Para testar o mesmo caminho localmente, execute `PAGES_BASE_PATH=/espetinhodojapa/ bun run build` e `PAGES_BASE_PATH=/espetinhodojapa/ bun run preview`.

## Supabase

Em **Authentication → URL Configuration**, configure a URL final do Pages, com a barra no fim, como **Site URL** e inclua essa URL na lista de redirecionamentos. Inclua também a URL local para desenvolvimento. Para o botão de login com Google, habilite o provedor Google em **Authentication → Providers**.

### Recuperar senha

Adicione `https://greenbox-dev.github.io/espetinhodojapa/redefinir-senha/` em **Authentication → URL Configuration → Redirect URLs**. Para testar um ambiente local, adicione também o endereço local da mesma rota. O Supabase precisa estar configurado para enviar os e-mails de redefinição aos usuários do site.

### Criar o banco em um projeto vazio

1. No painel do novo projeto, abra **SQL Editor → New query**, cole e execute
   [a migração inicial](supabase/migrations/20261207000100_espetinho_core.sql).
   Com a CLI já vinculada ao projeto novo, o comando equivalente é `supabase db push`.
2. Configure as variáveis públicas do site e publique o build. Crie a conta que administrará a
   barraquinha pelo próprio site e confirme o e-mail se o Supabase solicitar.
3. No **SQL Editor**, substitua `dono@exemplo.com` pelo e-mail da conta criada e execute:

   ```sql
   begin;
   insert into public.user_roles (user_id, role)
   select id, 'admin' from public.profiles where email = 'dono@exemplo.com'
   on conflict (user_id, role) do nothing;
   update public.profiles set user_type = 'produtor'
   where email = 'dono@exemplo.com'
   returning id, name, user_type;
   commit;
   ```

   O resultado deve conter a conta esperada. A conta deve sair e entrar novamente para carregar o perfil de dono.
4. Cadastre um item e, com outra conta, faça um pedido. Confira o estoque, a fila, a mudança
   de status e o aviso no sino quando o pedido estiver pronto.

A migração cobre pedidos para retirada, com um estabelecimento por pedido, e avisos no aplicativo.
O banco armazena preferências de push e e-mail, que exigem integração de envio. Entrega, B2B,
pedidos recorrentes e o resgate de recompensas ainda precisam de suas próprias migrações ou integrações.
