import { useState, useEffect } from 'react';
import { Box, Heading, Flex, Text, SimpleGrid, Stat, StatLabel, StatNumber, StatHelpText, Button } from '@chakra-ui/react';
import { supabase } from '../lib/supabaseClient';
import TodoList from '../components/TodoList';
import { AddIcon } from '@chakra-ui/icons';
import ProjectsCard from '../components/ProjectsCard';
import FileUpload from '../components/FileUpload';
import RecentActivityFeed from '../components/RecentActivityFeed';

export default function Dashboard({ user }) {
  const [stats, setStats] = useState({
    completedTodos: 0,
    pendingTodos: 0,
    totalProjects: 0,
    totalFiles: 0
  });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (user) {
      fetchStats();
    }
  }, [user]);

  const fetchStats = async () => {
    setLoading(true);
    
    try {
      // Fetch completed todos
      const { data: completedTodos, error: completedError } = await supabase
        .from('todos')
        .select('count')
        .eq('user_id', user.id)
        .eq('is_complete', true);
      
      // Fetch pending todos
      const { data: pendingTodos, error: pendingError } = await supabase
        .from('todos')
        .select('count')
        .eq('user_id', user.id)
        .eq('is_complete', false);

      // Fetch projects count
      const { data: projects, error: projectsError } = await supabase
        .from('projects')
        .select('count')
        .eq('user_id', user.id);

      // Fetch files count
      const { data: files, error: filesError } = await supabase
        .storage
        .from('user_files')
        .list(user.id);

      if (completedError) console.error('Error fetching completed todos:', completedError);
      if (pendingError) console.error('Error fetching pending todos:', pendingError);
      if (projectsError) console.error('Error fetching projects:', projectsError);
      if (filesError) console.error('Error fetching files:', filesError);

      setStats({
        completedTodos: completedTodos ? completedTodos[0]?.count || 0 : 0,
        pendingTodos: pendingTodos ? pendingTodos[0]?.count || 0 : 0,
        totalProjects: projects ? projects[0]?.count || 0 : 0,
        totalFiles: files ? files.length : 0
      });
    } catch (error) {
      console.error('Error fetching stats:', error);
    } finally {
      setLoading(false);
    }
  };

  return (
    <Box p={5}>
      <Flex mb={5} justifyContent="space-between" alignItems="center">
        <Heading as="h1" size="xl">Dashboard</Heading>
        <Text>Welcome back, {user.email}</Text>
      </Flex>

      <SimpleGrid columns={{ base: 1, md: 2, lg: 4 }} spacing={5} mb={8}>
        <Stat bg="white" p={4} borderRadius="md" boxShadow="sm">
          <StatLabel>Completed Tasks</StatLabel>
          <StatNumber>{loading ? '...' : stats.completedTodos}</StatNumber>
          <StatHelpText>Tasks you've finished</StatHelpText>
        </Stat>
        
        <Stat bg="white" p={4} borderRadius="md" boxShadow="sm">
          <StatLabel>Pending Tasks</StatLabel>
          <StatNumber>{loading ? '...' : stats.pendingTodos}</StatNumber>
          <StatHelpText>Tasks that need attention</StatHelpText>
        </Stat>
        
        <Stat bg="white" p={4} borderRadius="md" boxShadow="sm">
          <StatLabel>Projects</StatLabel>
          <StatNumber>{loading ? '...' : stats.totalProjects}</StatNumber>
          <StatHelpText>Active projects</StatHelpText>
        </Stat>
        
        <Stat bg="white" p={4} borderRadius="md" boxShadow="sm">
          <StatLabel>Files</StatLabel>
          <StatNumber>{loading ? '...' : stats.totalFiles}</StatNumber>
          <StatHelpText>Uploaded files</StatHelpText>
        </Stat>
      </SimpleGrid>

      <SimpleGrid columns={{ base: 1, lg: 2 }} spacing={8}>
        <Box bg="white" p={5} borderRadius="md" boxShadow="sm">
          <Flex justifyContent="space-between" alignItems="center" mb={4}>
            <Heading as="h2" size="md">Your Tasks</Heading>
            <Button leftIcon={<AddIcon />} colorScheme="teal" size="sm">Add Task</Button>
          </Flex>
          <TodoList user={user} />
        </Box>

        <SimpleGrid columns={1} spacing={8}>
          <Box bg="white" p={5} borderRadius="md" boxShadow="sm">
            <Heading as="h2" size="md" mb={4}>Recent Projects</Heading>
            <ProjectsCard user={user} />
          </Box>

          <Box bg="white" p={5} borderRadius="md" boxShadow="sm">
            <Heading as="h2" size="md" mb={4}>Upload Files</Heading>
            <FileUpload user={user} />
          </Box>
        </SimpleGrid>
      </SimpleGrid>

      <Box mt={8} bg="white" p={5} borderRadius="md" boxShadow="sm">
        <Heading as="h2" size="md" mb={4}>Recent Activity</Heading>
        <RecentActivityFeed user={user} />
      </Box>
    </Box>
  );
}
