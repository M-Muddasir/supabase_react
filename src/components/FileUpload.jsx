import { useState } from 'react';
import { 
  Box, 
  Button, 
  FormControl,
  FormLabel, 
  Input, 
  Text, 
  Progress, 
  useToast,
  List,
  ListItem,
  HStack,
  Icon,
  Link
} from '@chakra-ui/react';
import { AttachmentIcon, DownloadIcon, DeleteIcon } from '@chakra-ui/icons';
import { supabase } from '../lib/supabaseClient';
import { useEffect } from 'react';

export default function FileUpload({ user }) {
  const [uploading, setUploading] = useState(false);
  const [progress, setProgress] = useState(0);
  const [files, setFiles] = useState([]);
  const [loading, setLoading] = useState(true);
  const toast = useToast();

  useEffect(() => {
    if (user) fetchFiles();
  }, [user]);

  const fetchFiles = async () => {
    try {
      setLoading(true);
      
      const { data, error } = await supabase
        .storage
        .from('userfiles')
        .list(user.id, {
          sortBy: { column: 'created_at', order: 'desc' }
        });

      if (error) throw error;

      setFiles(data || []);
    } catch (error) {
      console.error('Error fetching files:', error.message);
      toast({
        title: 'Error',
        description: 'Failed to fetch files.',
        status: 'error',
        duration: 5000,
        isClosable: true,
      });
    } finally {
      setLoading(false);
    }
  };

  const uploadFile = async (event) => {
    try {
      setUploading(true);
      setProgress(0);

      if (!event.target.files || event.target.files.length === 0) {
        throw new Error('You must select a file to upload.');
      }

      const file = event.target.files[0];
      const fileExt = file.name.split('.').pop();
      const filePath = `${user.id}/${Math.random().toString(36).substring(2)}.${fileExt}`;
      
      // Simulate upload progress
      const interval = setInterval(() => {
        setProgress((prev) => {
          if (prev >= 95) {
            clearInterval(interval);
            return 95;
          }
          return prev + 5;
        });
      }, 100);

      const { error } = await supabase.storage
        .from('userfiles')
        .upload(filePath, file, {
          cacheControl: '3600',
          upsert: false
        });

      clearInterval(interval);
      setProgress(100);

      if (error) throw error;

      toast({
        title: 'Success',
        description: 'File uploaded successfully',
        status: 'success',
        duration: 5000,
        isClosable: true,
      });

      // Refresh the file list
      fetchFiles();
      
    } catch (error) {
      console.error('Error uploading file:', error.message);
      toast({
        title: 'Error',
        description: error.message,
        status: 'error',
        duration: 5000,
        isClosable: true,
      });
    } finally {
      setUploading(false);
      setProgress(0);
      // Reset the file input
      event.target.value = '';
    }
  };

  const downloadFile = async (path) => {
    try {
      const { data, error } = await supabase.storage
        .from('userfiles')
        .download(path);
        
      if (error) throw error;

      const url = URL.createObjectURL(data);
      const a = document.createElement('a');
      a.href = url;
      a.download = path.split('/').pop();
      a.click();
      URL.revokeObjectURL(url);
    } catch (error) {
      console.error('Error downloading file:', error.message);
      toast({
        title: 'Error',
        description: 'Failed to download file.',
        status: 'error',
        duration: 5000,
        isClosable: true,
      });
    }
  };

  const deleteFile = async (path) => {
    try {
      const { error } = await supabase.storage
        .from('userfiles')
        .remove([path]);

      if (error) throw error;

      setFiles(files.filter(file => file.name !== path.split('/').pop()));
      toast({
        title: 'Success',
        description: 'File deleted successfully.',
        status: 'success',
        duration: 3000,
        isClosable: true,
      });
    } catch (error) {
      console.error('Error deleting file:', error.message);
      toast({
        title: 'Error',
        description: 'Failed to delete file.',
        status: 'error',
        duration: 5000,
        isClosable: true,
      });
    }
  };

  return (
    <Box>
      <FormControl>
        <FormLabel htmlFor="file-upload">Upload a file</FormLabel>
        <Input
          id="file-upload"
          type="file"
          onChange={uploadFile}
          disabled={uploading}
          accept="image/*,.pdf,.doc,.docx,.txt,.xls,.xlsx"
          sx={{
            '::file-selector-button': {
              height: 10,
              padding: 0,
              mr: 4,
              background: 'none',
              border: 'none',
              fontWeight: 'bold'
            },
          }}
        />
      </FormControl>

      {uploading && (
        <Box mt={3}>
          <Text mb={1} fontSize="sm">Uploading: {progress}%</Text>
          <Progress value={progress} size="sm" colorScheme="teal" borderRadius="full" />
        </Box>
      )}

      <Box mt={4}>
        <Text mb={2} fontWeight="medium">Recent Files</Text>
        {loading ? (
          <Text fontSize="sm">Loading files...</Text>
        ) : files.length > 0 ? (
          <List spacing={2}>
            {files.slice(0, 3).map((file) => (
              <ListItem 
                key={file.id || file.name} 
                p={2}
                borderWidth="1px"
                borderRadius="md"
              >
                <HStack justifyContent="space-between">
                  <HStack>
                    <Icon as={AttachmentIcon} color="gray.500" />
                    <Text noOfLines={1} fontSize="sm">
                      {file.name}
                    </Text>
                  </HStack>
                  <HStack spacing={1}>
                    <Button
                      size="xs"
                      leftIcon={<DownloadIcon />}
                      onClick={() => downloadFile(`${user.id}/${file.name}`)}
                      colorScheme="blue"
                      variant="ghost"
                    >
                      Download
                    </Button>
                    <Button
                      size="xs"
                      leftIcon={<DeleteIcon />}
                      onClick={() => deleteFile(`${user.id}/${file.name}`)}
                      colorScheme="red"
                      variant="ghost"
                    >
                      Delete
                    </Button>
                  </HStack>
                </HStack>
              </ListItem>
            ))}
          </List>
        ) : (
          <Text fontSize="sm">No files uploaded yet.</Text>
        )}

        {files.length > 3 && (
          <Link fontSize="sm" color="teal.500" display="block" mt={2}>
            View all files ({files.length})
          </Link>
        )}
      </Box>
    </Box>
  );
}
