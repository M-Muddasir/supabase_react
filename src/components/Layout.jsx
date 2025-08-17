import { Box } from '@chakra-ui/react';
import Navbar from './Navbar';
import { Outlet } from 'react-router-dom';

export default function Layout({ user }) {
  return (
    <Box minH="100vh" bg="gray.50">
      <Navbar user={user} />
      <Box as="main">
        <Outlet />
      </Box>
    </Box>
  );
}
