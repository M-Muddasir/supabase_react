import { useState, useEffect } from 'react';
import {
  Box,
  Heading,
  Text,
  SimpleGrid,
  Card,
  CardBody,
  CardHeader,
  Select,
  Tabs,
  TabList,
  TabPanels,
  Tab,
  TabPanel,
  Flex,
  Stat,
  StatLabel,
  StatNumber,
  HStack,
  Skeleton
} from '@chakra-ui/react';
import { 
  LineChart, 
  Line, 
  BarChart, 
  Bar, 
  PieChart, 
  Pie, 
  Cell,
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  Legend, 
  ResponsiveContainer 
} from 'recharts';
import { supabase } from '../lib/supabaseClient';

export default function Analytics({ user }) {
  const [loading, setLoading] = useState(true);
  const [period, setPeriod] = useState('week');
  const [activityData, setActivityData] = useState([]);
  const [projectsData, setProjectsData] = useState([]);
  const [taskCompletionData, setTaskCompletionData] = useState([]);
  const [summaryStats, setSummaryStats] = useState({
    totalTasks: 0,
    completedTasks: 0,
    completionRate: 0,
    totalProjects: 0,
    averageTasksPerDay: 0
  });

  useEffect(() => {
    if (user) fetchAnalyticsData();
  }, [user, period]);

  const fetchAnalyticsData = async () => {
    setLoading(true);
    
    try {
      // Fetch todos data
      const { data: todos, error: todosError } = await supabase
        .from('todos')
        .select('*')
        .eq('user_id', user.id);
        
      if (todosError) throw todosError;
      
      // Fetch projects data
      const { data: projects, error: projectsError } = await supabase
        .from('projects')
        .select('*')
        .eq('user_id', user.id);
        
      if (projectsError) throw projectsError;
      
      // Process analytics data
      processActivityData(todos);
      processProjectsData(projects);
      processTaskCompletionData(todos);
      calculateSummaryStats(todos, projects);
      
    } catch (error) {
      console.error('Error fetching analytics data:', error.message);
    } finally {
      setLoading(false);
    }
  };

  const processActivityData = (todos) => {
    // Get date range based on selected period
    const today = new Date();
    const startDate = new Date();
    
    if (period === 'week') {
      startDate.setDate(today.getDate() - 7);
    } else if (period === 'month') {
      startDate.setMonth(today.getMonth() - 1);
    } else if (period === 'year') {
      startDate.setFullYear(today.getFullYear() - 1);
    }

    // Generate date range
    const dateRange = [];
    const currentDate = new Date(startDate);
    while (currentDate <= today) {
      dateRange.push(new Date(currentDate));
      currentDate.setDate(currentDate.getDate() + 1);
    }

    // Count tasks by date
    const dailyActivity = dateRange.map(date => {
      const dateStr = date.toISOString().split('T')[0];
      const createdTasks = todos.filter(todo => 
        todo.inserted_at && todo.inserted_at.split('T')[0] === dateStr
      ).length;
      const completedTasks = todos.filter(todo => 
        todo.is_complete && 
        todo.inserted_at && 
        todo.inserted_at.split('T')[0] === dateStr
      ).length;
      
      return {
        date: dateStr,
        created: createdTasks,
        completed: completedTasks
      };
    });

    setActivityData(dailyActivity);
  };

  const processProjectsData = (projects) => {
    // Count tasks by project status
    const projectsByStatus = projects.reduce((acc, project) => {
      const status = project.status || 'No Status';
      if (!acc[status]) {
        acc[status] = 0;
      }
      acc[status]++;
      return acc;
    }, {});

    // Convert to array format for charts
    const projectsChartData = Object.entries(projectsByStatus).map(([status, count]) => ({
      name: status,
      value: count
    }));

    setProjectsData(projectsChartData);
  };

  const processTaskCompletionData = (todos) => {
    // Group tasks by completion status
    const completedTasks = todos.filter(todo => todo.is_complete).length;
    const pendingTasks = todos.filter(todo => !todo.is_complete).length;
    
    setTaskCompletionData([
      { name: 'Completed', value: completedTasks },
      { name: 'Pending', value: pendingTasks }
    ]);
  };

  const calculateSummaryStats = (todos, projects) => {
    // Calculate overall statistics
    const totalTasks = todos.length;
    const completedTasks = todos.filter(todo => todo.is_complete).length;
    const completionRate = totalTasks > 0 ? Math.round((completedTasks / totalTasks) * 100) : 0;
    const totalProjects = projects.length;
    
    // Calculate tasks per day
    const taskDates = todos.map(todo => todo.inserted_at?.split('T')[0]).filter(Boolean);
    const uniqueDays = [...new Set(taskDates)].length;
    const averageTasksPerDay = uniqueDays > 0 ? Math.round((totalTasks / uniqueDays) * 10) / 10 : 0;
    
    setSummaryStats({
      totalTasks,
      completedTasks,
      completionRate,
      totalProjects,
      averageTasksPerDay
    });
  };

  // Colors for charts
  const COLORS = ['#0088FE', '#00C49F', '#FFBB28', '#FF8042', '#8884d8', '#82ca9d'];

  return (
    <Box p={5}>
      <Flex justify="space-between" align="center" mb={6}>
        <Heading as="h1" size="xl">Analytics Dashboard</Heading>
        <Select 
          width="200px" 
          value={period} 
          onChange={(e) => setPeriod(e.target.value)}
        >
          <option value="week">Last 7 Days</option>
          <option value="month">Last 30 Days</option>
          <option value="year">Last Year</option>
        </Select>
      </Flex>

      {/* Summary Statistics */}
      <SimpleGrid columns={{ base: 1, md: 3, lg: 5 }} spacing={4} mb={6}>
        <Card>
          <CardBody>
            <Stat>
              <StatLabel>Total Tasks</StatLabel>
              {loading ? (
                <Skeleton height="24px" width="60px" />
              ) : (
                <StatNumber>{summaryStats.totalTasks}</StatNumber>
              )}
            </Stat>
          </CardBody>
        </Card>
        
        <Card>
          <CardBody>
            <Stat>
              <StatLabel>Completed Tasks</StatLabel>
              {loading ? (
                <Skeleton height="24px" width="60px" />
              ) : (
                <StatNumber>{summaryStats.completedTasks}</StatNumber>
              )}
            </Stat>
          </CardBody>
        </Card>
        
        <Card>
          <CardBody>
            <Stat>
              <StatLabel>Completion Rate</StatLabel>
              {loading ? (
                <Skeleton height="24px" width="60px" />
              ) : (
                <StatNumber>{summaryStats.completionRate}%</StatNumber>
              )}
            </Stat>
          </CardBody>
        </Card>
        
        <Card>
          <CardBody>
            <Stat>
              <StatLabel>Total Projects</StatLabel>
              {loading ? (
                <Skeleton height="24px" width="60px" />
              ) : (
                <StatNumber>{summaryStats.totalProjects}</StatNumber>
              )}
            </Stat>
          </CardBody>
        </Card>
        
        <Card>
          <CardBody>
            <Stat>
              <StatLabel>Avg. Tasks/Day</StatLabel>
              {loading ? (
                <Skeleton height="24px" width="60px" />
              ) : (
                <StatNumber>{summaryStats.averageTasksPerDay}</StatNumber>
              )}
            </Stat>
          </CardBody>
        </Card>
      </SimpleGrid>

      {/* Charts */}
      <Tabs colorScheme="teal" isLazy>
        <TabList>
          <Tab>Activity Trends</Tab>
          <Tab>Project Distribution</Tab>
          <Tab>Task Completion</Tab>
        </TabList>

        <TabPanels>
          {/* Activity Trends Chart */}
          <TabPanel>
            <Card>
              <CardHeader>
                <Heading size="md">Activity Trends</Heading>
              </CardHeader>
              <CardBody>
                {loading ? (
                  <Skeleton height="400px" />
                ) : (
                  <Box h="400px">
                    <ResponsiveContainer width="100%" height="100%">
                      <LineChart
                        data={activityData}
                        margin={{ top: 5, right: 30, left: 20, bottom: 5 }}
                      >
                        <CartesianGrid strokeDasharray="3 3" />
                        <XAxis dataKey="date" />
                        <YAxis />
                        <Tooltip />
                        <Legend />
                        <Line 
                          type="monotone" 
                          dataKey="created" 
                          name="Tasks Created" 
                          stroke="#8884d8" 
                          activeDot={{ r: 8 }} 
                        />
                        <Line 
                          type="monotone" 
                          dataKey="completed" 
                          name="Tasks Completed" 
                          stroke="#82ca9d" 
                        />
                      </LineChart>
                    </ResponsiveContainer>
                  </Box>
                )}
              </CardBody>
            </Card>
          </TabPanel>

          {/* Project Distribution Chart */}
          <TabPanel>
            <Card>
              <CardHeader>
                <Heading size="md">Project Status Distribution</Heading>
              </CardHeader>
              <CardBody>
                {loading ? (
                  <Skeleton height="400px" />
                ) : (
                  <Box h="400px">
                    <ResponsiveContainer width="100%" height="100%">
                      <PieChart>
                        <Pie
                          data={projectsData}
                          cx="50%"
                          cy="50%"
                          labelLine={false}
                          label={({ name, percent }) => `${name}: ${(percent * 100).toFixed(0)}%`}
                          outerRadius={150}
                          fill="#8884d8"
                          dataKey="value"
                        >
                          {projectsData.map((entry, index) => (
                            <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                          ))}
                        </Pie>
                        <Tooltip />
                        <Legend />
                      </PieChart>
                    </ResponsiveContainer>
                  </Box>
                )}
              </CardBody>
            </Card>
          </TabPanel>

          {/* Task Completion Chart */}
          <TabPanel>
            <Card>
              <CardHeader>
                <Heading size="md">Task Completion Status</Heading>
              </CardHeader>
              <CardBody>
                {loading ? (
                  <Skeleton height="400px" />
                ) : (
                  <Box h="400px">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart
                        data={taskCompletionData}
                        margin={{ top: 5, right: 30, left: 20, bottom: 5 }}
                      >
                        <CartesianGrid strokeDasharray="3 3" />
                        <XAxis dataKey="name" />
                        <YAxis />
                        <Tooltip />
                        <Legend />
                        <Bar dataKey="value" name="Tasks" fill="#8884d8">
                          {taskCompletionData.map((entry, index) => (
                            <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                          ))}
                        </Bar>
                      </BarChart>
                    </ResponsiveContainer>
                  </Box>
                )}
              </CardBody>
            </Card>
          </TabPanel>
        </TabPanels>
      </Tabs>
    </Box>
  );
}
