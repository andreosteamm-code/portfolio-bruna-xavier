# Bruna Xavier — Portfólio Fotográfico Interativo 3D

Portfólio imersivo desenvolvido com **React**, **Vite**, **Tailwind CSS v4**, **Framer Motion**, **React Three Fiber / Drei** e **Supabase** (Postgres, Auth e Storage).

## Funcionalidades

- **Livro Radial 3D Interativo (`/`)**: cilindro vertical 360° de folhas flutuantes com abertura frontal dinâmica em "V", sombra de contato, desfoque bokeh óptico ao expandir fotos, carregamento rápido por miniaturas WebP e exibição em alta definição sob demanda.
- **Atmosfera Golden Hour**: fundo quente com sombras de folhagens, pétalas flutuantes, tipografia editorial (*Cormorant Garamond* + *Montserrat*) e responsividade mobile-first.
- **Painel Administrativo Protegido (`/admin`)**:
  - Login seguro com **Supabase Auth** (`signInWithPassword`) e proteção de rotas.
  - Upload múltiplo via *drag-and-drop* com barra de progresso por arquivo.
  - Compressão automática no navegador para **WebP** (foto principal até `2400px` + miniatura `400px`).
  - Grade com reordenação por arrastar e soltar (`display_order`), edição de legenda, definição de foto de capa (`is_cover`) e exclusão sincronizada (Storage + Postgres).
  - Gerenciamento de categorias e configurações gerais (`site_settings`: bio do *Sobre a Bruna*, WhatsApp, Instagram e TikTok).

---

## 1. Configuração Local

### Pré-requisitos
- Node.js 18+
- Projeto configurado no [Supabase](https://supabase.com)

### Instalação e variáveis de ambiente

```bash
npm install