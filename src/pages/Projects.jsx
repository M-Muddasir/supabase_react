import { useState, useEffect } from 'react';
import { 
  Box, 
  Heading, 
  Button, 
  SimpleGrid, 
  useDisclosure, 
  Modal, 
  ModalOverlay, 
  ModalContent, 
  ModalHeader, 
  ModalBody, 
  ModalCloseButton,
  FormControl,
  FormLabel,
  Input,
  Textarea,
  Select,
  useToast,
  HStack,
  Card,
  CardHeader,
  CardBody,
  CardFooter,
  Text,
  Progress,
  Badge,
  IconButton
} from '@chakra-ui/react';
import { AddIcon, DeleteIcon, EditIcon } from '@chakra-ui/icons';
import { supabase } from '../lib/supabaseClient';

export default function Projects({ user }) {
  const [projects, setProjects] = useState([]);
  const [loading, setLoading] = useState(true);
  const [isEditing, setIsEditing] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [formData, setFormData] = useState({
    name: '',
    description: '',
    status: 'Planning',
    tasks_done: 0,
    tasks_total: 0
  });
  
  const { isOpen, onOpen, onClose } = useDisclosure();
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
        .order('created_at', { ascending: false });

      if (error) {
        console.error('Error fetching projects:', error.message);
        // Don't throw here - we'll handle the error gracefully
        setProjects([]);
      } else {

      // Set up real-time subscription
      const projectSubscription = supabase
        .channel('projects-channel')
        .on('postgres_changes', 
          { 
            event: '*', 
            schema: 'public', 
            table: 'projects',
            filter: `user_id=eq.${user.id}`
          }, 
          (payload) => {
            if (payload.eventType === 'INSERT') {
              setProjects(prev => [payload.new, ...prev]);
            } else if (payload.eventType === 'UPDATE') {
              setProjects(prev => 
                prev.map(project => project.id === payload.new.id ? payload.new : project)
              );
            } else if (payload.eventType === 'DELETE') {
              setProjects(prev => prev.filter(project => project.id !== payload.old.id));
            }
          }
        )
        .subscribe();

        setProjects(data || []);
      }
      
      return () => {
        projectSubscription.unsubscribe();
      };
      
    } catch (error) {
      console.error('Error in projects subscription:', error.message);
      // Only show toast for critical errors
      if (error.message !== 'Connection closed' && error.message !== 'Realtime channel closed') {
        toast({
          title: 'Connection Error',
          description: 'There was an issue with real-time updates.',
          status: 'warning',
          duration: 5000,
          isClosable: true,
        });
      }
    } finally {
      setLoading(false);
    }
  };

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData({
      ...formData,
      [name]: name === 'tasks_done' || name === 'tasks_total' ? parseInt(value, 10) || 0 : value
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!formData.name.trim()) {
      toast({
        title: 'Error',
        description: 'Project name is required.',
        status: 'error',
        duration: 3000,
        isClosable: true,
      });
      return;
    }

    try {
      let result;
      
      if (isEditing && editingId) {
        // Update existing project
        result = await supabase
          .from('projects')
          .update({
            name: formData.name,
            description: formData.description,
            status: formData.status,
            tasks_done: formData.tasks_done,
            tasks_total: formData.tasks_total,
            updated_at: new Date().toISOString()
          })
          .eq('id', editingId)
          .eq('user_id', user.id) // Security check
          .select();
          
        if (result.error) throw result.error;
        
        toast({
          title: 'Success',
          description: 'Project updated successfully.',
          status: 'success',
          duration: 3000,
          isClosable: true,
        });
      } else {
        // Insert new project
        result = await supabase
          .from('projects')
          .insert([{
            name: formData.name,
            description: formData.description,
            status: formData.status,
            tasks_done: formData.tasks_done,
            tasks_total: formData.tasks_total,
            user_id: user.id
          }])
          .select();
          
        if (result.error) throw result.error;
        
        toast({
          title: 'Success',
          description: 'Project created successfully.',
          status: 'success',
          duration: 3000,
          isClosable: true,
        });
      }
      
      // Using real-time subscription to update UI

      // Reset form and edit state
      setFormData({
        name: '',
        description: '',
        status: 'Planning',
        tasks_done: 0,
        tasks_total: 0
      });
      setIsEditing(false);
      setEditingId(null);

      onClose();
    } catch (error) {
      console.error('Error creating project:', error.message);
      toast({
        title: 'Error',
        description: error.message,
        status: 'error',
        duration: 5000,
        isClosable: true,
      });
    }
  };

  const handleEditProject = (project) => {
    setFormData({
      name: project.name,
      description: project.description || '',
      status: project.status,
      tasks_done: project.tasks_done || 0,
      tasks_total: project.tasks_total || 0
    });
    setIsEditing(true);
    setEditingId(project.id);
    onOpen();
  };

  const deleteProject = async (id) => {
    try {
      const { error } = await supabase
        .from('projects')
        .delete()
        .eq('id', id);

      if (error) throw error;

      // Let real-time handle the UI update
      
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
    switch (status?.toLowerCase()) {
      case 'completed':
        return 'green';
      case 'in progress':
        return 'blue';
      case 'planning':
        return 'purple';
      case 'on hold':
        return 'orange';
      case 'cancelled':
        return 'red';
      default:
        return 'gray';
    }
  };

  return (
    <Box p={5}>
      <HStack justify="space-between" mb={6}>
        <Heading as="h1" size="xl">Projects</Heading>
        <Button 
          leftIcon={<AddIcon />} 
          colorScheme="teal" 
          onClick={onOpen}
        >
          New Project
        </Button>
      </HStack>

      {loading ? (
        <Text>Loading projects...</Text>
      ) : (
        <SimpleGrid columns={{ base: 1, md: 2, lg: 3 }} spacing={6}>
          {projects.map(project => (
            <Card key={project.id} variant="outline" size="md">
              <CardHeader pb={0}>
                <HStack justifyContent="space-between" alignItems="flex-start">
                  <Heading size="sm">
                    {project.name}
                  </Heading>
                  <Badge colorScheme={getStatusColor(project.status)}>
                    {project.status}
                  </Badge>
                </HStack>
              </CardHeader>
              <CardBody py={2}>
                <Text fontSize="sm" mb={2}>
                  {project.description || 'No description provided.'}
                </Text>
                
                <Box>
                  <HStack justifyContent="space-between" mb={1}>
                    <Text fontSize="xs">Progress</Text>
                    <Text fontSize="xs">
                      {project.tasks_done || 0}/{project.tasks_total || 0} tasks
                    </Text>
                  </HStack>
                  <Progress 
                    value={project.tasks_total ? (project.tasks_done / project.tasks_total) * 100 : 0} 
                    size="sm" 
                    colorScheme={getStatusColor(project.status)}
                    borderRadius="full"
                  />
                </Box>
              </CardBody>
              
              <CardFooter pt={0} justifyContent="space-between" alignItems="center">
                <Text fontSize="xs" color="gray.500">
                  Created: {new Date(project.created_at).toLocaleDateString()}
                </Text>
                <HStack spacing={1}>
                  <IconButton
                    aria-label="Edit project"
                    icon={<EditIcon />}
                    size="xs"
                    colorScheme="blue"
                    variant="ghost"
                    onClick={() => handleEditProject(project)}
                  />
                  <IconButton
                    aria-label="Delete project"
                    icon={<DeleteIcon />}
                    size="xs"
                    colorScheme="red"
                    variant="ghost"
                    onClick={() => deleteProject(project.id)}
                  />
                </HStack>
              </CardFooter>
            </Card>
          ))}

          {projects.length === 0 && (
            <Card variant="outline" p={6} textAlign="center">
              <Text>No projects yet. Click "New Project" to create one.</Text>
            </Card>
          )}
        </SimpleGrid>
      )}

      {/* New/Edit Project Modal */}
      <Modal isOpen={isOpen} onClose={() => {
        onClose();
        setIsEditing(false);
        setEditingId(null);
        setFormData({
          name: '',
          description: '',
          status: 'Planning',
          tasks_done: 0,
          tasks_total: 0
        });
      }}>
        <ModalOverlay />
        <ModalContent>
          <ModalHeader>{isEditing ? 'Edit Project' : 'Create New Project'}</ModalHeader>
          <ModalCloseButton />
          <ModalBody pb={6}>
            <form onSubmit={handleSubmit}>
              <FormControl isRequired mb={4}>
                <FormLabel>Project Name</FormLabel>
                <Input 
                  name="name" 
                  value={formData.name} 
                  onChange={handleInputChange} 
                  placeholder="Enter project name" 
                />
              </FormControl>

              <FormControl mb={4}>
                <FormLabel>Description</FormLabel>
                <Textarea 
                  name="description" 
                  value={formData.description} 
                  onChange={handleInputChange} 
                  placeholder="Enter project description" 
                  resize="vertical"
                  rows={3}
                />
              </FormControl>

              <FormControl mb={4}>
                <FormLabel>Status</FormLabel>
                <Select name="status" value={formData.status} onChange={handleInputChange}>
                  <option value="Planning">Planning</option>
                  <option value="In Progress">In Progress</option>
                  <option value="On Hold">On Hold</option>
                  <option value="Completed">Completed</option>
                  <option value="Cancelled">Cancelled</option>
                </Select>
              </FormControl>

              <HStack mb={4} spacing={4}>
                <FormControl>
                  <FormLabel>Tasks Done</FormLabel>
                  <Input 
                    name="tasks_done" 
                    type="number" 
                    value={formData.tasks_done} 
                    onChange={handleInputChange} 
                    min={0} 
                    max={formData.tasks_total}
                  />
                </FormControl>

                <FormControl>
                  <FormLabel>Total Tasks</FormLabel>
                  <Input 
                    name="tasks_total" 
                    type="number" 
                    value={formData.tasks_total} 
                    onChange={handleInputChange} 
                    min={0}
                  />
                </FormControl>
              </HStack>

              <HStack justify="flex-end" mt={6}>
                <Button mr={3} onClick={onClose}>Cancel</Button>
                <Button colorScheme="teal" type="submit">
                  {isEditing ? 'Save Changes' : 'Create Project'}
                </Button>
              </HStack>
            </form>
          </ModalBody>
        </ModalContent>
      </Modal>
    </Box>
  );
}
