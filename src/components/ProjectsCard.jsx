import { useState, useEffect } from 'react';
import { Box, VStack, HStack, Text, Badge, Progress, IconButton, useToast } from '@chakra-ui/react';
import { DeleteIcon, EditIcon } from '@chakra-ui/icons';
import { supabase } from '../lib/supabaseClient';

export default function ProjectsCard({ user }) {
  const [projects, setProjects] = useState([]);
  const [loading, setLoading] = useState(true);
  const toast = useToast();

  useEffect(() => {
    if (user) fetchProjects();
  }, [user]);

  const fetchProjects = async () => {
    try {
      setLoading(true);
      
      const { data, error } = await supabase
        .from('projects')
        .select('*')
        .eq('user_id', user.id)
        .order('created_at', { ascending: false })
        .limit(3);

      if (error) throw error;

      setProjects(data || []);
    } catch (error) {
      console.error('Error fetching projects:', error.message);
      toast({
        title: 'Error',
        description: 'Failed to fetch projects.',
        status: 'error',
        duration: 5000,
        isClosable: true,
      });
    } finally {
      setLoading(false);
    }
  };

  const deleteProject = async (id) => {
    try {
      const { error } = await supabase
        .from('projects')
        .delete()
        .eq('id', id);

      if (error) throw error;

      setProjects(projects.filter(project => project.id !== id));
      toast({
        title: 'Success',
        description: 'Project deleted.',
        status: 'success',
        duration: 3000,
        isClosable: true,
      });
    } catch (error) {
      console.error('Error deleting project:', error.message);
      toast({
        title: 'Error',
        description: 'Failed to delete project.',
        status: 'error',
        duration: 5000,
        isClosable: true,
      });
    }
  };

  const getStatusColor = (status) => {
    switch (status.toLowerCase()) {
      case 'completed':
        return 'green';
      case 'in progress':
        return 'blue';
      case 'on hold':
        return 'orange';
      default:
        return 'gray';
    }
  };

  const calculateCompletion = (tasks_done, tasks_total) => {
    if (tasks_total === 0) return 0;
    return (tasks_done / tasks_total) * 100;
  };

  if (loading) {
    return (
      <VStack spacing={4} align="stretch">
        <Box p={3} borderWidth="1px" borderRadius="md" bg="gray.50">
          <Text>Loading projects...</Text>
        </Box>
      </VStack>
    );
  }

  return (
    <VStack spacing={4} align="stretch">
      {projects.length > 0 ? (
        projects.map(project => (
          <Box 
            key={project.id} 
            p={4} 
            borderWidth="1px" 
            borderRadius="md" 
            bg="gray.50" 
            _hover={{ boxShadow: 'sm' }}
          >
            <HStack mb={2} justifyContent="space-between">
              <Text fontWeight="bold">{project.name}</Text>
              <HStack spacing={2}>
                <Badge colorScheme={getStatusColor(project.status)}>{project.status}</Badge>
                <IconButton 
                  size="sm" 
                  icon={<EditIcon />} 
                  aria-label="Edit project" 
                  variant="ghost"
                />
                <IconButton 
                  size="sm" 
                  icon={<DeleteIcon />} 
                  aria-label="Delete project" 
                  variant="ghost" 
                  colorScheme="red"
                  onClick={() => deleteProject(project.id)}
                />
              </HStack>
            </HStack>
            
            <Text fontSize="sm" color="gray.600" noOfLines={2}>
              {project.description || 'No description'}
            </Text>
            
            <Box mt={3}>
              <HStack justifyContent="space-between" mb={1}>
                <Text fontSize="xs">Progress</Text>
                <Text fontSize="xs">
                  {project.tasks_done || 0}/{project.tasks_total || 0} tasks
                </Text>
              </HStack>
              <Progress 
                value={calculateCompletion(project.tasks_done || 0, project.tasks_total || 0)} 
                size="sm" 
                colorScheme={getStatusColor(project.status)}
                borderRadius="full"
              />
            </Box>
          </Box>
        ))
      ) : (
        <Box p={4} borderWidth="1px" borderRadius="md" bg="gray.50">
          <Text>No projects yet. Create one to get started!</Text>
        </Box>
      )}
    </VStack>
  );
}
