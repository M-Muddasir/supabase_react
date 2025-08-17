import { useState, useEffect } from 'react';
import { 
  VStack, 
  HStack, 
  Box, 
  Text, 
  Avatar, 
  Icon, 
  Divider,
  useColorModeValue,
  Badge
} from '@chakra-ui/react';
import { 
  CheckIcon, 
  AddIcon, 
  TimeIcon, 
  EditIcon, 
  AttachmentIcon,
  DeleteIcon
} from '@chakra-ui/icons';
import { supabase } from '../lib/supabaseClient';

export default function RecentActivityFeed({ user }) {
  const [activities, setActivities] = useState([]);
  const [loading, setLoading] = useState(true);
  const bgHover = useColorModeValue('gray.50', 'gray.700');
  
  useEffect(() => {
    if (user) fetchActivities();
  }, [user]);

  const fetchActivities = async () => {
    setLoading(true);
    
    try {
      // In a real app, we would create an "activities" table or use other methods
      // to track user activities. Here we'll simulate it with various queries.
      
      // Get recent todos (created or completed)
      const { data: todos, error: todosError } = await supabase
        .from('todos')
        .select('*')
        .eq('user_id', user.id)
        .order('inserted_at', { ascending: false })
        .limit(5);
        
      if (todosError) throw todosError;
      
      // Format todos into activity items
      const todoActivities = todos.map(todo => ({
        id: `todo-${todo.id}`,
        type: todo.is_complete ? 'todo_completed' : 'todo_created',
        createdAt: todo.inserted_at,
        data: {
          todoId: todo.id,
          todoText: todo.task,
          isComplete: todo.is_complete
        }
      }));
      
      // In a real app, we would fetch more types of activities from our database
      // e.g., file uploads, project updates, etc.
      
      // Add some simulated file activities
      const fileActivities = [
        {
          id: 'file-1',
          type: 'file_uploaded',
          createdAt: new Date(Date.now() - 2 * 60 * 60 * 1000).toISOString(),
          data: {
            fileName: 'project-proposal.pdf',
            fileSize: '2.4 MB'
          }
        },
        {
          id: 'file-2',
          type: 'file_deleted',
          createdAt: new Date(Date.now() - 12 * 60 * 60 * 1000).toISOString(),
          data: {
            fileName: 'outdated-spec.docx'
          }
        }
      ];
      
      // Add some simulated project activities
      const projectActivities = [
        {
          id: 'project-1',
          type: 'project_created',
          createdAt: new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString(),
          data: {
            projectName: 'Website Redesign',
            projectStatus: 'In Progress'
          }
        },
        {
          id: 'project-2',
          type: 'project_updated',
          createdAt: new Date(Date.now() - 3 * 24 * 60 * 60 * 1000).toISOString(),
          data: {
            projectName: 'Mobile App',
            projectStatus: 'Completed',
            previousStatus: 'In Progress'
          }
        }
      ];
      
      // Combine all activities and sort by creation date
      const allActivities = [...todoActivities, ...fileActivities, ...projectActivities]
        .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))
        .slice(0, 10); // Limit to 10 activities
        
      setActivities(allActivities);
    } catch (error) {
      console.error('Error fetching activities:', error);
    } finally {
      setLoading(false);
    }
  };
  
  const getActivityIcon = (type) => {
    switch (type) {
      case 'todo_created':
        return <Icon as={AddIcon} color="green.500" />;
      case 'todo_completed':
        return <Icon as={CheckIcon} color="blue.500" />;
      case 'file_uploaded':
        return <Icon as={AttachmentIcon} color="purple.500" />;
      case 'file_deleted':
        return <Icon as={DeleteIcon} color="red.500" />;
      case 'project_created':
        return <Icon as={AddIcon} color="orange.500" />;
      case 'project_updated':
        return <Icon as={EditIcon} color="yellow.500" />;
      default:
        return <Icon as={TimeIcon} color="gray.500" />;
    }
  };
  
  const getActivityText = (activity) => {
    switch (activity.type) {
      case 'todo_created':
        return `You created a new task: "${activity.data.todoText}"`;
      case 'todo_completed':
        return `You completed the task: "${activity.data.todoText}"`;
      case 'file_uploaded':
        return `You uploaded a file: ${activity.data.fileName} (${activity.data.fileSize})`;
      case 'file_deleted':
        return `You deleted file: ${activity.data.fileName}`;
      case 'project_created':
        return `You created a new project: ${activity.data.projectName}`;
      case 'project_updated':
        return `Project "${activity.data.projectName}" status changed to ${activity.data.projectStatus}`;
      default:
        return 'Unknown activity';
    }
  };
  
  const formatTime = (timeString) => {
    const date = new Date(timeString);
    const now = new Date();
    const diffMs = now - date;
    const diffMins = Math.round(diffMs / 60000);
    const diffHrs = Math.round(diffMs / 3600000);
    const diffDays = Math.round(diffMs / 86400000);
    
    if (diffMins < 60) {
      return `${diffMins} min${diffMins !== 1 ? 's' : ''} ago`;
    } else if (diffHrs < 24) {
      return `${diffHrs} hour${diffHrs !== 1 ? 's' : ''} ago`;
    } else if (diffDays < 7) {
      return `${diffDays} day${diffDays !== 1 ? 's' : ''} ago`;
    } else {
      return date.toLocaleDateString();
    }
  };
  
  const getActivityStatus = (activity) => {
    switch (activity.type) {
      case 'todo_completed':
        return <Badge colorScheme="green">Completed</Badge>;
      case 'project_created':
        return <Badge colorScheme="purple">New</Badge>;
      case 'project_updated':
        if (activity.data.projectStatus === 'Completed') {
          return <Badge colorScheme="green">Completed</Badge>;
        }
        return <Badge colorScheme="blue">{activity.data.projectStatus}</Badge>;
      default:
        return null;
    }
  };

  if (loading) {
    return <Text>Loading activity feed...</Text>;
  }

  return (
    <VStack spacing={0} align="stretch" divider={<Divider />}>
      {activities.length > 0 ? (
        activities.map((activity) => (
          <Box 
            key={activity.id} 
            py={3} 
            px={2} 
            _hover={{ bg: bgHover }} 
            transition="background-color 0.2s"
            borderRadius="md"
          >
            <HStack spacing={4} align="start">
              <Avatar 
                size="sm" 
                name={user.email} 
                bg="teal.500" 
                icon={getActivityIcon(activity.type)} 
              />
              
              <Box flex="1">
                <HStack justifyContent="space-between" mb={1}>
                  <Text fontSize="sm" fontWeight="medium">
                    {getActivityText(activity)}
                  </Text>
                  {getActivityStatus(activity)}
                </HStack>
                
                <Text fontSize="xs" color="gray.500">
                  {formatTime(activity.createdAt)}
                </Text>
              </Box>
            </HStack>
          </Box>
        ))
      ) : (
        <Box py={3}>
          <Text>No recent activity.</Text>
        </Box>
      )}
    </VStack>
  );
}
