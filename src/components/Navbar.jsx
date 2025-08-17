import { useEffect, useState } from 'react';
import {
  Box,
  Flex,
  HStack,
  Link,
  IconButton,
  Button,
  Menu,
  MenuButton,
  MenuList,
  MenuItem,
  MenuDivider,
  useDisclosure,
  useColorModeValue,
  Stack,
  Avatar,
  Text,
  Badge,
} from '@chakra-ui/react';
import { 
  HamburgerIcon, 
  CloseIcon, 
  ChevronDownIcon,
  BellIcon 
} from '@chakra-ui/icons';
import { Link as RouterLink, useLocation } from 'react-router-dom';
import { supabase } from '../lib/supabaseClient';

const Links = [
  { name: 'Dashboard', to: '/' },
  { name: 'Projects', to: '/projects' },
  { name: 'Files', to: '/files' },
  { name: 'Analytics', to: '/analytics' }
];

const NavLink = ({ children, to }) => {
  const location = useLocation();
  const isActive = location.pathname === to;
  
  return (
    <Link
      as={RouterLink}
      px={2}
      py={1}
      rounded={'md'}
      _hover={{
        textDecoration: 'none',
        bg: useColorModeValue('gray.200', 'gray.700'),
      }}
      bg={isActive ? useColorModeValue('gray.200', 'gray.700') : 'transparent'}
      fontWeight={isActive ? 'bold' : 'normal'}
      to={to}>
      {children}
    </Link>
  );
};

export default function Navbar({ user }) {
  const { isOpen, onOpen, onClose } = useDisclosure();
  const [notifications, setNotifications] = useState([]);
  const [profile, setProfile] = useState({
    username: '',
    avatar_url: null
  });
  
  useEffect(() => {
    if (user) {
      fetchProfile();
      fetchNotifications();
    }
  }, [user]);
  
  const fetchProfile = async () => {
    try {
      const { data, error } = await supabase
        .from('profiles')
        .select('username, avatar_url')
        .eq('id', user.id)
        .single();
        
      if (error && error.code !== 'PGRST116') {
        console.error('Error fetching profile:', error.message);
        return;
      }
      
      if (data) {
        setProfile({
          username: data.username,
          avatar_url: data.avatar_url
        });
      }
    } catch (error) {
      console.error('Error fetching profile:', error.message);
    }
  };
  
  const fetchNotifications = async () => {
    try {
      // Simulated notifications - in a real app, fetch from database
      setNotifications([
        { id: 1, message: 'Your task "Update documentation" is due tomorrow', isRead: false },
        { id: 2, message: 'John commented on your project', isRead: false },
        { id: 3, message: 'New file uploaded to your project', isRead: true }
      ]);
    } catch (error) {
      console.error('Error fetching notifications:', error.message);
    }
  };
  
  const handleSignOut = async () => {
    await supabase.auth.signOut();
  };
  
  const unreadCount = notifications.filter(n => !n.isRead).length;

  return (
    <Box
      bg={useColorModeValue('white', 'gray.900')}
      px={4}
      boxShadow="sm"
      position="sticky"
      top={0}
      zIndex={10}>
      <Flex h={16} alignItems={'center'} justifyContent={'space-between'}>
        <IconButton
          size={'md'}
          icon={isOpen ? <CloseIcon /> : <HamburgerIcon />}
          aria-label={'Open Menu'}
          display={{ md: 'none' }}
          onClick={isOpen ? onClose : onOpen}
        />
        <HStack spacing={8} alignItems={'center'}>
          <Text
            fontSize="xl"
            fontWeight="bold"
            bgGradient="linear(to-r, teal.500, green.500)"
            bgClip="text">
            Supabase App
          </Text>
          <HStack as={'nav'} spacing={4} display={{ base: 'none', md: 'flex' }}>
            {Links.map((link) => (
              <NavLink key={link.name} to={link.to}>{link.name}</NavLink>
            ))}
          </HStack>
        </HStack>
        <Flex alignItems={'center'}>
          <Menu>
            <MenuButton
              as={Button}
              variant={'ghost'}
              rightIcon={unreadCount ? <Badge colorScheme="red" borderRadius="full">{unreadCount}</Badge> : null}
              mr={2}>
              <BellIcon boxSize={5} />
            </MenuButton>
            <MenuList>
              {notifications.length > 0 ? (
                <>
                  {notifications.map(notification => (
                    <MenuItem key={notification.id} opacity={notification.isRead ? 0.7 : 1}>
                      <Text fontSize="sm" fontWeight={notification.isRead ? 'normal' : 'bold'}>
                        {notification.message}
                      </Text>
                    </MenuItem>
                  ))}
                  <MenuDivider />
                  <MenuItem fontSize="sm" textAlign="center">
                    Mark all as read
                  </MenuItem>
                </>
              ) : (
                <MenuItem>No notifications</MenuItem>
              )}
            </MenuList>
          </Menu>

          <Menu>
            <MenuButton
              as={Button}
              rounded={'full'}
              variant={'link'}
              cursor={'pointer'}
              minW={0}>
              <HStack>
                <Avatar
                  size={'sm'}
                  src={profile.avatar_url}
                  name={profile.username || user?.email || 'User'}
                />
                <Box display={{ base: 'none', md: 'block' }}>
                  <Text fontSize="sm" fontWeight="medium">
                    {profile.username || user?.email?.split('@')[0] || 'User'}
                  </Text>
                </Box>
                <ChevronDownIcon />
              </HStack>
            </MenuButton>
            <MenuList>
              <MenuItem as={RouterLink} to="/profile">Profile</MenuItem>
              <MenuItem as={RouterLink} to="/settings">Settings</MenuItem>
              <MenuDivider />
              <MenuItem onClick={handleSignOut}>Sign Out</MenuItem>
            </MenuList>
          </Menu>
        </Flex>
      </Flex>

      {isOpen ? (
        <Box pb={4} display={{ md: 'none' }}>
          <Stack as={'nav'} spacing={4}>
            {Links.map((link) => (
              <NavLink key={link.name} to={link.to}>{link.name}</NavLink>
            ))}
          </Stack>
        </Box>
      ) : null}
    </Box>
  );
}
