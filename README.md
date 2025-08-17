# React + Supabase Todo App

A modern Todo application built with React and Supabase, providing user authentication and real-time database functionality.

## Features

- User authentication (signup, login, logout)
- Todo management (create, read, update, delete)
- Real-time data synchronization
- Secure Row-Level Security (RLS) policies
- Modern, responsive UI

## Prerequisites

- Node.js (v16+)
- npm or yarn
- A Supabase account (free tier available)

## Supabase Setup

1. Create a new Supabase project at [https://app.supabase.io](https://app.supabase.io)

2. Once your project is created, navigate to the SQL Editor and execute the following SQL commands to set up your database:

```sql
-- Create a table for todos
CREATE TABLE todos (
  id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
  user_id UUID REFERENCES auth.users NOT NULL,
  task TEXT NOT NULL,
  is_complete BOOLEAN DEFAULT FALSE,
  inserted_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Set up Row Level Security
ALTER TABLE todos ENABLE ROW LEVEL SECURITY;

-- Create policy for user's own todos
CREATE POLICY "Users can only CRUD their own todos" 
  ON todos 
  FOR ALL 
  USING (auth.uid() = user_id);
```

3. Go to the Authentication settings and configure your authentication providers as needed

4. From your project's dashboard, obtain the following credentials:
   - Project URL
   - Public/Anonymous API key

## Environment Setup

1. Copy the `.env` file to `.env.local` (which is git-ignored)

```bash
cp .env .env.local
```

2. Add your Supabase credentials to `.env.local`:

```
VITE_SUPABASE_URL=your_supabase_project_url
VITE_SUPABASE_ANON_KEY=your_supabase_anon_key
```

## Installation

```bash
# Install dependencies
npm install

# Start development server
npm run dev
```

## Building for Production

```bash
npm run build
```

This will create an optimized build in the `dist` folder.

## Deployment

This section provides detailed instructions for deploying your Supabase React application to popular hosting platforms.

### Deploying to Netlify

1. **Prepare your repository**
   - Push your code to a GitHub, GitLab, or Bitbucket repository

2. **Sign up/Login to Netlify**
   - Go to [netlify.com](https://www.netlify.com/) and sign in

3. **Import your repository**
   - Click "New site from Git"
   - Select your Git provider and authorize Netlify
   - Select your repository

4. **Configure build settings**
   - Build command: `npm run build`
   - Publish directory: `dist`
   - Click "Show advanced" and set Node version to `16` or higher

5. **Set up environment variables**
   - After deployment, go to Site settings > Environment variables
   - Add the following variables:
     ```
     VITE_SUPABASE_URL=your_supabase_project_url
     VITE_SUPABASE_ANON_KEY=your_supabase_anon_key
     ```

6. **Configure Supabase Authentication URLs**
   - In your Supabase dashboard, go to Authentication > URL Configuration
   - Add your Netlify domain to the list of allowed redirect URLs:
     - For site URL: `https://your-netlify-app.netlify.app`
     - For redirect URLs: `https://your-netlify-app.netlify.app/**`

7. **Trigger a new deploy**
   - Go to the Deploys tab and click "Trigger deploy"

8. **Set up custom domain (optional)**
   - Go to Site settings > Domain management
   - Follow the instructions to set up your custom domain

### Deploying to Vercel

1. **Prepare your repository**
   - Push your code to a GitHub, GitLab, or Bitbucket repository

2. **Sign up/Login to Vercel**
   - Go to [vercel.com](https://vercel.com/) and sign in

3. **Import your repository**
   - Click "New Project"
   - Import your repository
   - Select the repository from the list

4. **Configure project settings**
   - Framework preset: Select "Vite"
   - Build and Output settings should be auto-detected
   - Click "Environment Variables" and add:
     ```
     VITE_SUPABASE_URL=your_supabase_project_url
     VITE_SUPABASE_ANON_KEY=your_supabase_anon_key
     ```

5. **Deploy**
   - Click "Deploy"

6. **Configure Supabase Authentication URLs**
   - In your Supabase dashboard, go to Authentication > URL Configuration
   - Add your Vercel domain to the list of allowed redirect URLs:
     - For site URL: `https://your-project-name.vercel.app`
     - For redirect URLs: `https://your-project-name.vercel.app/**`

7. **Set up custom domain (optional)**
   - Go to Project Settings > Domains
   - Follow the instructions to set up your custom domain

## Project Structure

```
/src
  /components       # React components
  /lib              # Utility functions including Supabase client
  App.jsx           # Main application component
  App.css           # Global styles
  main.jsx          # Application entry point
```

## Learn More

- [Supabase Documentation](https://supabase.io/docs)
- [React Documentation](https://reactjs.org/)
- [Vite Documentation](https://vitejs.dev/)

