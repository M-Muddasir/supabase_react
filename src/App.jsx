import { useState, useEffect } from 'react';
import { ChakraProvider, Box, Spinner } from '@chakra-ui/react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import './App.css';

// Supabase Client
import { supabase } from './lib/supabaseClient';

// Authentication Components
import Auth from './components/Auth';

// Layout
import Layout from './components/Layout';

// Pages
import Dashboard from './pages/Dashboard';
import Projects from './pages/Projects';
import Profile from './pages/Profile';
import Files from './pages/Files';
import Analytics from './pages/Analytics';
import TodoList from './components/TodoList';

function App() {
  const [session, setSession] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    // Get session from Supabase auth
    supabase.auth.getSession().then(({ data: { session } }) => {
      setSession(session);
      setLoading(false);
    });

    // Listen for auth changes
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      setSession(session);
      setLoading(false);
    });

    return () => subscription.unsubscribe();
  }, []);

  // Protected route wrapper
  const ProtectedRoute = ({ children }) => {
    if (loading) {
      return (
        <Box 
          display="flex" 
          justifyContent="center" 
          alignItems="center" 
          minHeight="100vh"
        >
          <Spinner size="xl" color="teal.500" />
        </Box>
      );
    }
    
    if (!session) {
      return <Navigate to="/login" />;
    }

    return children;
  };

  return (
    <ChakraProvider>
      <Router>
        <Routes>
          {/* Auth Route */}
          <Route 
            path="/login" 
            element={!session ? <Auth /> : <Navigate to="/" />} 
          />
          
          {/* Protected Routes with Layout */}
          <Route 
            path="/" 
            element={
              <ProtectedRoute>
                <Layout user={session?.user} />
              </ProtectedRoute>
            } 
          >
            <Route index element={<Dashboard user={session?.user} />} />
            <Route path="projects" element={<Projects user={session?.user} />} />
            <Route path="todos" element={<TodoList user={session?.user} />} />
            <Route path="profile" element={<Profile user={session?.user} />} />
            <Route path="files" element={<Files user={session?.user} />} />
            <Route path="analytics" element={<Analytics user={session?.user} />} />
            
            {/* Add more routes as needed */}
            
            {/* 404 Route */}
            <Route path="*" element={<Navigate to="/" />} />
          </Route>
        </Routes>
      </Router>
    </ChakraProvider>
  );
}

export default App;
