import { useState, useEffect } from 'react';
import {
  Box,
  Heading,
  Button,
  Table,
  Thead,
  Tbody,
  Tr,
  Th,
  Td,
  Badge,
  IconButton,
  HStack,
  Text,
  VStack,
  Input,
  Progress,
  useToast,
  Menu,
  MenuButton,
  MenuList,
  MenuItem,
  Card,
  CardBody,
  Divider,
  SimpleGrid,
  Flex,
  Skeleton
} from '@chakra-ui/react';
import { 
  AddIcon, 
  DeleteIcon, 
  DownloadIcon, 
  ChevronDownIcon,
  ViewIcon
} from '@chakra-ui/icons';
import { supabase } from '../lib/supabaseClient';

export default function Files({ user }) {
  const [files, setFiles] = useState([]);
  const [uploading, setUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [loading, setLoading] = useState(true);
  const [selectedFile, setSelectedFile] = useState(null);
  const [filePreview, setFilePreview] = useState(null);
  const toast = useToast();

  useEffect(() => {
    if (user) fetchFiles();
  }, [user]);

  const fetchFiles = async () => {
    try {
      setLoading(true);
      
      // List all files in the user's folder
      const { data, error } = await supabase
        .storage
        .from('user_files')
        .list(user.id, {
          sortBy: { column: 'created_at', order: 'desc' }
        });

      if (error) throw error;

      // Get URLs and metadata for each file
      const filesWithUrls = await Promise.all(
        data.map(async (file) => {
          const { data: urlData } = supabase
            .storage
            .from('user_files')
            .getPublicUrl(`${user.id}/${file.name}`);

          return {
            ...file,
            url: urlData.publicUrl,
            type: getFileType(file.name),
          };
        })
      );

      setFiles(filesWithUrls);
    } catch (error) {
      console.error('Error fetching files:', error.message);
      toast({
        title: 'Error',
        description: 'Failed to fetch files.',
        status: 'error',
        duration: 3000,
        isClosable: true,
      });
    } finally {
      setLoading(false);
    }
  };

  const getFileType = (filename) => {
    const extension = filename.split('.').pop().toLowerCase();
    
    // Map of common file extensions to file types
    const fileTypes = {
      'pdf': 'document',
      'doc': 'document',
      'docx': 'document',
      'xls': 'spreadsheet',
      'xlsx': 'spreadsheet',
      'ppt': 'presentation',
      'pptx': 'presentation',
      'jpg': 'image',
      'jpeg': 'image',
      'png': 'image',
      'gif': 'image',
      'svg': 'image',
      'mp4': 'video',
      'mov': 'video',
      'avi': 'video',
      'mp3': 'audio',
      'wav': 'audio',
      'txt': 'text',
      'zip': 'archive',
      'rar': 'archive',
      '7z': 'archive',
      'json': 'code',
      'js': 'code',
      'html': 'code',
      'css': 'code',
    };
    
    return fileTypes[extension] || 'other';
  };

  const uploadFile = async (event) => {
    try {
      const file = event.target.files[0];
      if (!file) return;

      setUploading(true);
      setUploadProgress(0);

      const filePath = `${user.id}/${file.name}`;
      
      // Create custom upload function to track progress
      const { error } = await supabase.storage
        .from('user_files')
        .upload(filePath, file, {
          upsert: true,
          onUploadProgress: (progress) => {
            const percent = (progress.loaded / progress.total) * 100;
            setUploadProgress(percent);
          },
        });

      if (error) throw error;

      toast({
        title: 'Upload successful',
        status: 'success',
        duration: 3000,
        isClosable: true,
      });

      // Refresh the file list
      fetchFiles();
      
      // Reset file input
      event.target.value = '';
    } catch (error) {
      console.error('Error uploading file:', error.message);
      toast({
        title: 'Upload failed',
        description: error.message,
        status: 'error',
        duration: 3000,
        isClosable: true,
      });
    } finally {
      setUploading(false);
      setUploadProgress(0);
    }
  };

  const downloadFile = async (file) => {
    try {
      const { data, error } = await supabase
        .storage
        .from('user_files')
        .download(`${user.id}/${file.name}`);

      if (error) throw error;

      // Create download link
      const downloadLink = URL.createObjectURL(data);
      const a = document.createElement('a');
      a.href = downloadLink;
      a.download = file.name;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      
      toast({
        title: 'Download started',
        status: 'success',
        duration: 2000,
        isClosable: true,
      });
    } catch (error) {
      console.error('Error downloading file:', error.message);
      toast({
        title: 'Download failed',
        description: error.message,
        status: 'error',
        duration: 3000,
        isClosable: true,
      });
    }
  };

  const deleteFile = async (file) => {
    try {
      const { error } = await supabase
        .storage
        .from('user_files')
        .remove([`${user.id}/${file.name}`]);

      if (error) throw error;
      
      // Update local state
      setFiles(files.filter(f => f.name !== file.name));
      
      toast({
        title: 'File deleted',
        status: 'success',
        duration: 2000,
        isClosable: true,
      });
    } catch (error) {
      console.error('Error deleting file:', error.message);
      toast({
        title: 'Error',
        description: 'Failed to delete file.',
        status: 'error',
        duration: 3000,
        isClosable: true,
      });
    }
  };
  
  const previewFile = (file) => {
    if (['image', 'pdf'].includes(file.type)) {
      setFilePreview(file.url);
      setSelectedFile(file);
    } else {
      toast({
        title: 'Preview not available',
        description: 'This file type cannot be previewed.',
        status: 'info',
        duration: 2000,
        isClosable: true,
      });
    }
  };
  
  const closePreview = () => {
    setFilePreview(null);
    setSelectedFile(null);
  };
  
  const getFileSizeDisplay = (sizeInBytes) => {
    if (sizeInBytes < 1024) {
      return `${sizeInBytes} B`;
    } else if (sizeInBytes < 1024 * 1024) {
      return `${(sizeInBytes / 1024).toFixed(1)} KB`;
    } else {
      return `${(sizeInBytes / (1024 * 1024)).toFixed(1)} MB`;
    }
  };
  
  const getFileTypeColor = (type) => {
    const typeColors = {
      'document': 'blue',
      'spreadsheet': 'green',
      'presentation': 'orange',
      'image': 'purple',
      'video': 'red',
      'audio': 'pink',
      'text': 'gray',
      'archive': 'yellow',
      'code': 'teal',
      'other': 'gray'
    };
    
    return typeColors[type] || 'gray';
  };
  
  const renderFilesList = () => {
    if (loading) {
      return (
        <VStack spacing={4} align="stretch">
          {[1, 2, 3].map(i => (
            <Skeleton key={i} height="60px" />
          ))}
        </VStack>
      );
    }
    
    if (files.length === 0) {
      return (
        <Box textAlign="center" py={10}>
          <Text color="gray.500">No files uploaded yet</Text>
          <Button 
            mt={4} 
            leftIcon={<AddIcon />} 
            onClick={() => document.getElementById('file-input').click()}
          >
            Upload your first file
          </Button>
        </Box>
      );
    }
    
    return (
      <Table variant="simple">
        <Thead>
          <Tr>
            <Th>Name</Th>
            <Th>Type</Th>
            <Th>Size</Th>
            <Th>Created</Th>
            <Th>Actions</Th>
          </Tr>
        </Thead>
        <Tbody>
          {files.map((file) => (
            <Tr key={file.id}>
              <Td>
                <Text noOfLines={1}>{file.name}</Text>
              </Td>
              <Td>
                <Badge colorScheme={getFileTypeColor(file.type)}>
                  {file.type}
                </Badge>
              </Td>
              <Td>{getFileSizeDisplay(file.metadata?.size || 0)}</Td>
              <Td>{new Date(file.created_at).toLocaleDateString()}</Td>
              <Td>
                <HStack spacing={2}>
                  <IconButton
                    icon={<ViewIcon />}
                    aria-label="Preview file"
                    size="sm"
                    onClick={() => previewFile(file)}
                  />
                  <IconButton
                    icon={<DownloadIcon />}
                    aria-label="Download file"
                    size="sm"
                    onClick={() => downloadFile(file)}
                  />
                  <IconButton
                    icon={<DeleteIcon />}
                    aria-label="Delete file"
                    size="sm"
                    colorScheme="red"
                    onClick={() => deleteFile(file)}
                  />
                </HStack>
              </Td>
            </Tr>
          ))}
        </Tbody>
      </Table>
    );
  };

  return (
    <Box p={5}>
      <Flex justify="space-between" align="center" mb={6}>
        <Heading as="h1" size="xl">Files</Heading>
        
        <HStack>
          <Input
            id="file-input"
            type="file"
            onChange={uploadFile}
            hidden
          />
          <Button
            leftIcon={<AddIcon />}
            colorScheme="teal"
            onClick={() => document.getElementById('file-input').click()}
            isLoading={uploading}
            loadingText={`Uploading ${Math.round(uploadProgress)}%`}
          >
            Upload File
          </Button>
          
          <Menu>
            <MenuButton as={Button} rightIcon={<ChevronDownIcon />}>
              Sort By
            </MenuButton>
            <MenuList>
              <MenuItem>Name (A-Z)</MenuItem>
              <MenuItem>Name (Z-A)</MenuItem>
              <MenuItem>Newest First</MenuItem>
              <MenuItem>Oldest First</MenuItem>
              <MenuItem>Size (Largest)</MenuItem>
              <MenuItem>Size (Smallest)</MenuItem>
            </MenuList>
          </Menu>
        </HStack>
      </Flex>
      
      {uploading && (
        <Box mb={4}>
          <Text mb={1}>Uploading file... {Math.round(uploadProgress)}%</Text>
          <Progress value={uploadProgress} size="sm" colorScheme="teal" />
        </Box>
      )}
      
      <Card variant="outline" mb={filePreview ? 4 : 0}>
        <CardBody p={0}>
          {renderFilesList()}
        </CardBody>
      </Card>
      
      {filePreview && (
        <Card variant="outline" mt={4}>
          <CardBody>
            <Flex justify="space-between" mb={4}>
              <Heading size="md">{selectedFile?.name}</Heading>
              <Button size="sm" onClick={closePreview}>Close Preview</Button>
            </Flex>
            <Box borderWidth={1} borderRadius="md" overflow="hidden">
              {selectedFile?.type === 'image' ? (
                <img 
                  src={filePreview} 
                  alt={selectedFile?.name} 
                  style={{ maxWidth: '100%', maxHeight: '500px', margin: '0 auto', display: 'block' }} 
                />
              ) : selectedFile?.type === 'pdf' ? (
                <iframe 
                  src={filePreview} 
                  width="100%" 
                  height="500px" 
                  title={selectedFile?.name}
                />
              ) : (
                <Box p={8} textAlign="center">
                  <Text>Preview not available for this file type</Text>
                </Box>
              )}
            </Box>
          </CardBody>
        </Card>
      )}
    </Box>
  );
}
