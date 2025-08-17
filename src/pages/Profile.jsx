import { useState, useEffect } from 'react';
import {
  Box,
  Heading,
  VStack,
  FormControl,
  FormLabel,
  Input,
  Button,
  Flex,
  Avatar,
  Text,
  useToast,
  Card,
  CardHeader,
  CardBody,
  SimpleGrid,
  Stat,
  StatLabel,
  StatNumber,
  StatHelpText,
  Divider,
  HStack,
  Switch,
  Badge,
  useColorModeValue
} from '@chakra-ui/react';
import { supabase } from '../lib/supabaseClient';

export default function Profile({ user }) {
  const [loading, setLoading] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [profile, setProfile] = useState({
    username: '',
    website: '',
    avatar_url: null
  });
  const [stats, setStats] = useState({
    todoCount: 0,
    completedTasks: 0,
    projectCount: 0,
    filesCount: 0
  });
  const [settings, setSettings] = useState({
    emailNotifications: true,
    twoFactorAuth: false,
    publicProfile: false
  });
  
  const toast = useToast();
  const bgColor = useColorModeValue('white', 'gray.700');

  useEffect(() => {
    if (user) {
      getProfile();
      fetchUserStats();
    }
  }, [user]);

  async function getProfile() {
    try {
      setLoading(true);
      
      const { data, error } = await supabase
        .from('profiles')
        .select('username, website, avatar_url')
        .eq('id', user.id)
        .single();

      if (error) {
        if (error.code === 'PGRST116') {
          // Profile doesn't exist, create one
          const { error: insertError } = await supabase
            .from('profiles')
            .insert([{ 
              id: user.id, 
              username: user.email.split('@')[0], 
              avatar_url: null 
            }]);
          
          if (insertError) throw insertError;
          
          setProfile({
            username: user.email.split('@')[0],
            website: '',
            avatar_url: null
          });
        } else {
          throw error;
        }
      } else if (data) {
        setProfile({
          username: data.username || '',
          website: data.website || '',
          avatar_url: data.avatar_url
        });
      }
    } catch (error) {
      console.error('Error loading profile:', error.message);
      toast({
        title: 'Error',
        description: 'Failed to load profile.',
        status: 'error',
        duration: 5000,
        isClosable: true,
      });
    } finally {
      setLoading(false);
    }
  }
  
  async function fetchUserStats() {
    try {
      // Fetch todo stats
      const { data: todos, error: todosError } = await supabase
        .from('todos')
        .select('*')
        .eq('user_id', user.id);
      
      if (todosError) throw todosError;
      
      const completedTasks = todos?.filter(todo => todo.is_complete).length || 0;
      
      // Fetch project count
      const { data: projects, error: projectsError } = await supabase
        .from('projects')
        .select('count')
        .eq('user_id', user.id);
        
      if (projectsError) throw projectsError;
      
      // Fetch files count
      const { data: files, error: filesError } = await supabase
        .storage
        .from('user_files')
        .list(user.id);
        
      if (filesError) throw filesError;
      
      setStats({
        todoCount: todos?.length || 0,
        completedTasks,
        projectCount: projects?.[0]?.count || 0,
        filesCount: files?.length || 0
      });
    } catch (error) {
      console.error('Error fetching user stats:', error.message);
    }
  }

  async function updateProfile() {
    try {
      setLoading(true);
      
      const { error } = await supabase
        .from('profiles')
        .upsert({
          id: user.id,
          username: profile.username,
          website: profile.website,
          avatar_url: profile.avatar_url,
          updated_at: new Date()
        });

      if (error) throw error;
      
      toast({
        title: 'Success',
        description: 'Profile updated successfully!',
        status: 'success',
        duration: 3000,
        isClosable: true,
      });
    } catch (error) {
      console.error('Error updating profile:', error.message);
      toast({
        title: 'Error',
        description: 'Failed to update profile.',
        status: 'error',
        duration: 5000,
        isClosable: true,
      });
    } finally {
      setLoading(false);
    }
  }

  async function uploadAvatar(event) {
    try {
      setUploading(true);
      
      if (!event.target.files || event.target.files.length === 0) {
        throw new Error('You must select an image to upload.');
      }

      const file = event.target.files[0];
      const fileExt = file.name.split('.').pop();
      const filePath = `${user.id}/avatar.${fileExt}`;
      
      const { error: uploadError } = await supabase.storage
        .from('avatars')
        .upload(filePath, file, { upsert: true });

      if (uploadError) throw uploadError;
      
      // Get public URL
      const { data } = supabase.storage
        .from('avatars')
        .getPublicUrl(filePath);
        
      // Update profile with new avatar URL
      const updatedProfile = {
        ...profile,
        avatar_url: data.publicUrl
      };
      
      setProfile(updatedProfile);
      
      // Save to database
      const { error: updateError } = await supabase
        .from('profiles')
        .upsert({
          id: user.id,
          avatar_url: data.publicUrl,
          updated_at: new Date()
        });
        
      if (updateError) throw updateError;
      
      toast({
        title: 'Success',
        description: 'Avatar updated!',
        status: 'success',
        duration: 3000,
        isClosable: true,
      });
    } catch (error) {
      console.error('Error uploading avatar:', error.message);
      toast({
        title: 'Error',
        description: error.message,
        status: 'error',
        duration: 5000,
        isClosable: true,
      });
    } finally {
      setUploading(false);
      // Reset file input
      event.target.value = '';
    }
  }
  
  const handleSettingChange = (setting) => {
    setSettings({
      ...settings,
      [setting]: !settings[setting]
    });
    
    toast({
      title: 'Setting Updated',
      description: `${setting} has been ${!settings[setting] ? 'enabled' : 'disabled'}.`,
      status: 'info',
      duration: 2000,
      isClosable: true,
    });
  };

  return (
    <Box p={5}>
      <Heading as="h1" size="xl" mb={6}>Profile</Heading>
      
      <SimpleGrid columns={{ base: 1, md: 2 }} spacing={8}>
        <VStack spacing={6} align="stretch">
          <Card bg={bgColor}>
            <CardHeader pb={0}>
              <Heading size="md">User Information</Heading>
            </CardHeader>
            <CardBody>
              <Flex direction={{ base: 'column', sm: 'row' }} align="center" mb={6}>
                <Avatar 
                  size="xl" 
                  src={profile.avatar_url} 
                  name={profile.username || user.email} 
                  mr={{ base: 0, sm: 6 }} 
                  mb={{ base: 4, sm: 0 }}
                />
                <VStack align="start" flex={1} spacing={1}>
                  <Heading size="md">{profile.username || 'Set a username'}</Heading>
                  <Text fontSize="sm" color="gray.500">{user.email}</Text>
                  <FormControl mt={2}>
                    <FormLabel htmlFor="avatar" mb={1} cursor="pointer">
                      <Button size="sm" as="span" isLoading={uploading}>
                        {profile.avatar_url ? 'Change Avatar' : 'Upload Avatar'}
                      </Button>
                    </FormLabel>
                    <Input
                      id="avatar"
                      type="file"
                      accept="image/*"
                      onChange={uploadAvatar}
                      hidden
                    />
                  </FormControl>
                </VStack>
              </Flex>
              
              <form onSubmit={(e) => {
                e.preventDefault();
                updateProfile();
              }}>
                <FormControl mb={4}>
                  <FormLabel htmlFor="username">Username</FormLabel>
                  <Input
                    id="username"
                    type="text"
                    value={profile.username || ''}
                    onChange={(e) => setProfile({ ...profile, username: e.target.value })}
                  />
                </FormControl>
                
                <FormControl mb={4}>
                  <FormLabel htmlFor="website">Website</FormLabel>
                  <Input
                    id="website"
                    type="url"
                    value={profile.website || ''}
                    onChange={(e) => setProfile({ ...profile, website: e.target.value })}
                  />
                </FormControl>
                
                <Button
                  colorScheme="teal"
                  type="submit"
                  isLoading={loading}
                  mt={2}
                >
                  Update Profile
                </Button>
              </form>
            </CardBody>
          </Card>
          
          <Card bg={bgColor}>
            <CardHeader pb={0}>
              <Heading size="md">Account Settings</Heading>
            </CardHeader>
            <CardBody>
              <VStack spacing={4} align="stretch">
                <HStack justify="space-between">
                  <VStack align="start" spacing={0}>
                    <Text fontWeight="medium">Email Notifications</Text>
                    <Text fontSize="sm" color="gray.500">Receive email updates about your activity</Text>
                  </VStack>
                  <Switch 
                    isChecked={settings.emailNotifications}
                    onChange={() => handleSettingChange('emailNotifications')}
                    colorScheme="teal" 
                  />
                </HStack>
                
                <Divider />
                
                <HStack justify="space-between">
                  <VStack align="start" spacing={0}>
                    <Text fontWeight="medium">Two-Factor Authentication</Text>
                    <Text fontSize="sm" color="gray.500">Add an extra layer of security</Text>
                  </VStack>
                  <HStack>
                    <Badge colorScheme="orange">Premium</Badge>
                    <Switch 
                      isChecked={settings.twoFactorAuth}
                      onChange={() => handleSettingChange('twoFactorAuth')}
                      colorScheme="teal" 
                    />
                  </HStack>
                </HStack>
                
                <Divider />
                
                <HStack justify="space-between">
                  <VStack align="start" spacing={0}>
                    <Text fontWeight="medium">Public Profile</Text>
                    <Text fontSize="sm" color="gray.500">Make your profile visible to others</Text>
                  </VStack>
                  <Switch 
                    isChecked={settings.publicProfile}
                    onChange={() => handleSettingChange('publicProfile')}
                    colorScheme="teal" 
                  />
                </HStack>
              </VStack>
            </CardBody>
          </Card>
        </VStack>
        
        <VStack spacing={6} align="stretch">
          <Card bg={bgColor}>
            <CardHeader pb={0}>
              <Heading size="md">Your Activity</Heading>
            </CardHeader>
            <CardBody>
              <SimpleGrid columns={2} spacing={4} mb={4}>
                <Stat>
                  <StatLabel>Total Tasks</StatLabel>
                  <StatNumber>{stats.todoCount}</StatNumber>
                  <StatHelpText>
                    {stats.completedTasks} completed
                  </StatHelpText>
                </Stat>
                <Stat>
                  <StatLabel>Projects</StatLabel>
                  <StatNumber>{stats.projectCount}</StatNumber>
                  <StatHelpText>
                    Active projects
                  </StatHelpText>
                </Stat>
                <Stat>
                  <StatLabel>Files</StatLabel>
                  <StatNumber>{stats.filesCount}</StatNumber>
                  <StatHelpText>
                    Uploaded files
                  </StatHelpText>
                </Stat>
                <Stat>
                  <StatLabel>Account Age</StatLabel>
                  <StatNumber>
                    {user.created_at 
                      ? Math.ceil((new Date() - new Date(user.created_at)) / (1000 * 60 * 60 * 24))
                      : 0}
                  </StatNumber>
                  <StatHelpText>
                    Days
                  </StatHelpText>
                </Stat>
              </SimpleGrid>
            </CardBody>
          </Card>
          
          <Card bg={bgColor}>
            <CardHeader pb={0}>
              <Heading size="md">Account Management</Heading>
            </CardHeader>
            <CardBody>
              <VStack spacing={4} align="stretch">
                <Button colorScheme="blue" variant="outline">
                  Change Password
                </Button>
                <Button colorScheme="red" variant="outline">
                  Delete Account
                </Button>
              </VStack>
            </CardBody>
          </Card>
        </VStack>
      </SimpleGrid>
    </Box>
  );
}
