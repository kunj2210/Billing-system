import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Container,
  Grid,
  Paper,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Button,
  Typography,
  Box,
  IconButton,
  TextField,
  MenuItem,
  Divider,
  Chip,
  CircularProgress,
  Snackbar,
  Alert,
  Tooltip,
  Card,
  CardContent,
  CardHeader,
  Avatar,
  Stack,
  Stepper,
  Step,
  StepLabel,
  Backdrop,
  Fade,
  useTheme,
  alpha
} from '@mui/material';
import { InputAdornment } from '@mui/material';
import { LocalizationProvider } from '@mui/x-date-pickers/LocalizationProvider';
import { DatePicker } from '@mui/x-date-pickers/DatePicker';
import { AdapterDateFns } from '@mui/x-date-pickers/AdapterDateFns';
import {
  Add as AddIcon,
  Delete as DeleteIcon,
  GetApp as PdfIcon,
  Print as PrintIcon,
  Save as SaveIcon,
  Receipt as ReceiptIcon,
  Person as PersonIcon,
  Inventory as InventoryIcon,
  Calculate as CalculateIcon,
  AttachMoney as AttachMoneyIcon,
  ShoppingCart as ShoppingCartIcon,
  Store as StoreIcon
} from '@mui/icons-material';
import axios from 'axios';
import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';

function CreateBill() {
  const navigate = useNavigate();
  const [customers, setCustomers] = useState([]);
  const [products, setProducts] = useState([]);
  const [selectedCustomer, setSelectedCustomer] = useState('');
  const [billItems, setBillItems] = useState([{ productId: '', quantity: 1, pricePerUnit: 0, taxPerUnit: 0 }]);
  const [discount, setDiscount] = useState(0);
  const [receivedAmount, setReceivedAmount] = useState(0);
  const [dueBalance, setDueBalance] = useState(0);
  const [notes, setNotes] = useState('');
  const [invoiceDate, setInvoiceDate] = useState(new Date());
  const [businessInfo, setBusinessInfo] = useState({
    name: 'R.K TEX FEB',
    address: '69, Sachin GIDC, Surat',
    phone: '1234567890',
    gstNumber: '24AKPPP1343N1Z0',
  });

  // Form persistence
  const saveFormToStorage = () => {
    const formData = {
      selectedCustomer,
      billItems,
      discount,
      receivedAmount,
      notes,
      invoiceDate: invoiceDate.toISOString()
    };
    localStorage.setItem('createBillForm', JSON.stringify(formData));
  };

  const loadFormFromStorage = () => {
    try {
      const saved = localStorage.getItem('createBillForm');
      if (saved) {
        const formData = JSON.parse(saved);
        setSelectedCustomer(formData.selectedCustomer || '');
        setBillItems(formData.billItems || [{ productId: '', quantity: 1, pricePerUnit: 0, taxPerUnit: 0 }]);
        setDiscount(formData.discount || 0);
        setReceivedAmount(formData.receivedAmount || 0);
        setNotes(formData.notes || '');
        setInvoiceDate(formData.invoiceDate ? new Date(formData.invoiceDate) : new Date());
      }
    } catch (error) {
      console.error('Error loading form data:', error);
    }
  };

  const clearFormStorage = () => {
    localStorage.removeItem('createBillForm');
  };

  useEffect(() => {
    const fetchData = async () => {
      try {
        const [customersRes, productsRes] = await Promise.all([
          axios.get('http://localhost:5000/api/customers'),
          axios.get('http://localhost:5000/api/products'),
        ]);
        setCustomers(customersRes.data);
        setProducts(productsRes.data);
        // Load saved form data after products/customers are loaded
        loadFormFromStorage();
      } catch (error) {
        console.error('Error fetching data:', error);
      }
    };
    fetchData();
  }, []);

  // Save form data whenever it changes
  useEffect(() => {
    saveFormToStorage();
  }, [selectedCustomer, billItems, discount, receivedAmount, notes, invoiceDate]);

  const handleCustomerChange = (event) => {
    setSelectedCustomer(event.target.value);
  };

  const handleProductChange = (index, field, value) => {
    const newItems = [...billItems];
    if (field === 'productId') {
      const product = products.find(p => p._id === value);
      newItems[index] = {
        ...newItems[index],
        productId: value,
        pricePerUnit: product ? product.pricePerUnit : 0,
      };
    } else {
      newItems[index] = {
        ...newItems[index],
        [field]: value,
      };
    }
    setBillItems(newItems);
  };

  const addBillItem = () => {
    setBillItems([...billItems, { productId: '', quantity: 1, pricePerUnit: 0, taxPerUnit: 0 }]);
  };

  const removeBillItem = (index) => {
    const newItems = billItems.filter((_, i) => i !== index);
    setBillItems(newItems);
  };

  const calculateGSTFromItems = () => {
    return billItems.reduce((sum, item) => {
      const quantity = Number(item.quantity) || 0;
      const taxPerUnit = Number(item.taxPerUnit) || 0;
      return sum + quantity * taxPerUnit;
    }, 0);
  };

  const calculateTotal = () => {
    const subtotal = calculateSubTotal();
    const discountAmount = Number(discount) || 0;
    return subtotal - discountAmount;
  };

  const calculateSubTotal = () => {
    return billItems.reduce((sum, item) => {
      const quantity = Number(item.quantity) || 0;
      const pricePerUnit = Number(item.pricePerUnit) || 0;
      const taxPerUnit = Number(item.taxPerUnit) || 0;
      return sum + quantity * (pricePerUnit + taxPerUnit);
    }, 0);
  };

  const calculateGST = () => {
    return calculateGSTFromItems();
  };

  const handleGeneratePDF = () => {
    if (!selectedCustomer) {
      setSnackbar({
        open: true,
        message: 'Please select a customer before generating PDF',
        severity: 'warning'
      });
      return;
    }
    
    const customer = customers.find(c => c._id === selectedCustomer);
    if (!customer) {
      setSnackbar({
        open: true,
        message: 'Customer not found',
        severity: 'error'
      });
      return;
    }
    
    const doc = new jsPDF(); // Back to portrait orientation for better readability
    
    // Set document properties
    doc.setProperties({
      title: `Invoice - ${customer.name}`,
      subject: 'Invoice',
      author: businessInfo.name,
      keywords: 'invoice, bill, payment',
      creator: businessInfo.name
    });
    
    // Business Info - Fixed Header with GST information - OPTIMIZED FOR PORTRAIT
    doc.setLineWidth(0.5);
    doc.rect(10, 10, 180, 35); // Reduced width to 180mm for better page fit
    
    // Business name - Fixed alignment with adjusted Y position to ensure it's inside the box
    doc.setFontSize(13); // Slightly reduced font size for better fit
    doc.setFont(undefined, 'bold');
    doc.text(businessInfo.name, 100, 22, { align: 'center' }); // Centered at 100 (180/2 + 10)
    
    // Address and GST info - Adjusted Y positions to fit within the header box
    doc.setFontSize(9); // Reduced font size slightly
    doc.setFont(undefined, 'normal');
    doc.text(businessInfo.address, 100, 29, { align: 'center' }); // Centered
    doc.text(`Contact: ${businessInfo.phone}`, 100, 34, { align: 'center' }); // Centered
    doc.text(`GSTIN: ${businessInfo.gstNumber}`, 100, 39, { align: 'center' }); // Centered

    // Bill To section - Adjusted Y position to accommodate larger header
    let y = 45;
    doc.setFontSize(12);
    doc.setFont(undefined, 'bold');
    doc.text('BILL TO', 15, y);
    
    // Customer details - DYNAMIC VALUES
    doc.setFont(undefined, 'normal');
    doc.setFontSize(10);
    doc.text(customer?.name || 'Customer Name', 15, y + 6);
    doc.text(customer?.address || 'Customer Address', 15, y + 12);
    doc.text('India', 15, y + 18);
    doc.text(`Phone Number: ${customer?.phone || ''}`, 15, y + 24);
    doc.text(`GSTIN: ${customer?.gstNumber || ''}`, 15, y + 30);
    doc.text('Place of Supply: Gujarat', 15, y + 36);

    // Invoice details (right side) - DYNAMIC VALUES
    doc.text('Invoice No.', 140, y + 6);
    doc.text('(Auto-generated)', 180, y + 6);
    doc.text('Invoice Date', 140, y + 12);
    doc.text(new Date().toLocaleDateString(), 180, y + 12);

    // Predefined Table Structure - OPTIMIZED FOR PORTRAIT ORIENTATION
    y = 90; // Adjusted Y position for portrait layout
    const tableStartY = y;
    const rowHeight = 8; // Increased row height for better readability
    // Adjusted column widths and positions for portrait orientation - FIXED FOR PAGE FIT
    const colWidths = [15, 60, 20, 25, 25, 20]; // Total = 165 (optimized for page fit)
    const colPositions = [15, 30, 90, 110, 135, 160]; // Adjusted for page fit

    // Table Header - BLACK AND WHITE
    doc.setFillColor(0, 0, 0); // Changed to black
    doc.rect(15, y, 165, rowHeight, 'F'); // Adjusted width for page fit
    doc.setTextColor(255, 255, 255); // White text
    doc.setFont(undefined, 'bold');
    doc.setFontSize(9);
    
    doc.text('Sr. No.', colPositions[0] + 7.5, y + 5, { align: 'center' });
    doc.text('Items', colPositions[1] + 30, y + 5, { align: 'center' });
    doc.text('Quantity', colPositions[2] + 10, y + 5, { align: 'center' });
    doc.text('Price/Unit', colPositions[3] + 12.5, y + 5, { align: 'center' });
    doc.text('Tax/Unit', colPositions[4] + 12.5, y + 5, { align: 'center' });
    doc.text('Amount', colPositions[5] + 10, y + 5, { align: 'center' });

    y += rowHeight;

    // Predefined 15 rows - DYNAMIC DATA FILLS THESE ROWS
    doc.setTextColor(0, 0, 0);
    doc.setFont(undefined, 'normal');
    doc.setFontSize(9);

    const validItems = billItems.filter(item => item.productId && item.quantity > 0 && item.pricePerUnit > 0);
    
    // If no valid items, show a message
    if (validItems.length === 0) {
      setSnackbar({
        open: true,
        message: 'Please add at least one product to the bill before generating PDF',
        severity: 'warning'
      });
      return;
    }

    // Draw rows based on actual items (minimum 3 rows for better appearance)
    const numRows = Math.max(validItems.length, 3);
    for (let i = 0; i < numRows; i++) {
      // Row border
      doc.setLineWidth(0.3);
      doc.rect(15, y, 165, rowHeight); // Adjusted width for page fit
    
      // Column separators
      for (let j = 1; j < colPositions.length; j++) {
        doc.line(colPositions[j], y, colPositions[j], y + rowHeight);
      }

      // Fill with dynamic data if available
      if (i < validItems.length) {
        const item = validItems[i];
        const product = products.find(p => p._id === item.productId);
        const quantity = Number(item.quantity) || 0;
        const price = Number(item.pricePerUnit) || 0;
        const tax = Number(item.taxPerUnit) || 0;
        const total = quantity * price + quantity * tax;
        
        // Debug logging
        console.log('Item data:', { item, product, quantity, price, tax, total });

        // Sr. No.
        doc.text((i + 1).toString(), colPositions[0] + 7.5, y + 5, { align: 'center' });
        
        // Item name - truncate if too long (optimized for page fit)
        const itemName = product?.name || '';
        const truncatedName = itemName.length > 20 ? itemName.substring(0, 20) + '...' : itemName;
        doc.text(truncatedName, colPositions[1] + 2, y + 5);
        
        // Quantity
        doc.text(quantity.toString(), colPositions[2] + 10, y + 5, { align: 'center' });
        
        // Price - better formatting and centering
        doc.text(`Rs. ${price.toFixed(2)}`, colPositions[3] + 22.5, y + 5, { align: 'right' });
        
        // Tax - better formatting and centering
        doc.text(`Rs. ${tax.toFixed(2)}`, colPositions[4] + 22.5, y + 5, { align: 'right' });
        
        // Amount - better formatting and centering
        doc.text(`Rs. ${total.toFixed(2)}`, colPositions[5] + 18, y + 5, { align: 'right' });
      }

      y += rowHeight;
    }

    // Summary section with BLACK AND WHITE styling
    y += 5;
    
    // Calculate totals
    const subtotal = validItems.reduce((sum, item) => {
      const quantity = Number(item.quantity) || 0;
      const price = Number(item.pricePerUnit) || 0;
      const tax = Number(item.taxPerUnit) || 0;
      return sum + (quantity * price + quantity * tax);
    }, 0);
    
    const discountAmount = Number(discount) || 0;
    const total = subtotal - discountAmount;
    const received = Number(receivedAmount) || 0;
    const due = total - received;

    // Summary rows with BLACK AND WHITE borders
    const summaryRows = [
      { label: 'Sub Total', value: subtotal.toFixed(2), isBold: false },
      { label: 'Discount', value: discountAmount.toFixed(2), isBold: false },
      { label: 'Total', value: total.toFixed(2), isBold: true },
      { label: 'Received Amount', value: received.toFixed(2), isBold: false },
      { label: 'Due Balance', value: due.toFixed(2), isBold: true },
    ];

    summaryRows.forEach((row, index) => {
      // Draw row background - BLACK AND WHITE
      if (row.isBold) {
        doc.setFillColor(0, 0, 0); // Black background for important rows
        doc.rect(15, y, 165, rowHeight, 'F');
        doc.setTextColor(255, 255, 255); // White text
      } else {
        doc.setFillColor(245, 245, 245); // Light gray background
        doc.rect(15, y, 165, rowHeight, 'F');
        doc.setTextColor(0, 0, 0); // Black text
      }
      
      // Draw borders
      doc.setLineWidth(0.3);
      doc.setDrawColor(0, 0, 0);
      doc.rect(15, y, 165, rowHeight);
      doc.line(120, y, 120, y + rowHeight); // Separator line (adjusted for page fit)
      
      // Set font
      doc.setFont(undefined, row.isBold ? 'bold' : 'normal');
      doc.setFontSize(10);
      
      // Label
      doc.text(row.label, 20, y + 5);
      
              // Value - CENTERED IN COLUMN
        doc.text(`Rs. ${row.value}`, 175, y + 5, { align: 'right' });

      y += rowHeight;
    });

    y += 10; // Reduced spacing before signature section

    // Signature section with optimized positioning
    doc.setTextColor(0, 0, 0);
    doc.setFont(undefined, 'normal');
    doc.text('Authorised Signatory For', 160, y + 5); // Adjusted Y position
    doc.setFont(undefined, 'bold');
    // Ensure business name fits on page by limiting text width and positioning
    const maxWidth = 60; // Increased maximum width for business name to ensure full visibility
    doc.text(businessInfo.name, 160, y + 12, { maxWidth: maxWidth, align: 'center' }); // Added center alignment
    
    // Save the PDF with customer name and date
    const fileName = `Invoice_${customer.name.replace(/\s+/g, '_')}_${new Date().toISOString().split('T')[0]}.pdf`;
    doc.save(fileName);
    
    // Show success message
    setSnackbar({
      open: true,
      message: `PDF generated successfully as ${fileName}`,
      severity: 'success'
    });
  };

  const [loading, setLoading] = useState(false);
  const [snackbar, setSnackbar] = useState({
    open: false,
    message: '',
    severity: 'success'
  });

  const handleSnackbarClose = () => {
    setSnackbar({ ...snackbar, open: false });
  };

  const handleSaveBill = async () => {
    setLoading(true);
    try {
      if (!selectedCustomer) {
        setSnackbar({ open: true, message: 'Please select a customer', severity: 'warning' });
        setLoading(false);
        return;
      }

      const validItems = billItems
        .filter(item => item.productId && Number(item.quantity) > 0)
        .map(item => ({
          productId: item.productId,
          quantity: Number(item.quantity) || 0,
          pricePerUnit: Number(item.pricePerUnit) || 0,
          taxPerUnit: Number(item.taxPerUnit) || 0,
        }));

      if (validItems.length === 0) {
        setSnackbar({ open: true, message: 'Please add at least one valid item', severity: 'warning' });
        setLoading(false);
        return;
      }

      const payload = {
        customerId: selectedCustomer,
        items: validItems,
        discount: Number(discount) || 0,
        receivedAmount: Number(receivedAmount) || 0,
        date: invoiceDate ? new Date(invoiceDate).toISOString() : undefined,
        billType: 'sale',
        paymentStatus: (Number(receivedAmount) || 0) >= (calculateTotal() || 0) ? 'paid' : ((Number(receivedAmount) || 0) > 0 ? 'partial' : 'pending'),
        notes
      };

      const res = await axios.post('http://localhost:5000/api/bills', payload);
      setSnackbar({ open: true, message: 'Bill saved successfully!', severity: 'success' });
      
      // Clear form and storage after successful save
      clearFormStorage();
      setSelectedCustomer('');
      setBillItems([{ productId: '', quantity: 1, pricePerUnit: 0, taxPerUnit: 0 }]);
      setDiscount(0);
      setReceivedAmount(0);
      setNotes('');
      setInvoiceDate(new Date());
      
      navigate('/bills');
    } catch (error) {
      setSnackbar({
        open: true,
        message: 'Error saving bill: ' + (error.response?.data?.message || error.message),
        severity: 'error'
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <Container maxWidth="lg" sx={{ py: 4 }}>
      <Snackbar 
        open={snackbar.open} 
        autoHideDuration={6000} 
        onClose={handleSnackbarClose}
        anchorOrigin={{ vertical: 'top', horizontal: 'right' }}
      >
        <Alert onClose={handleSnackbarClose} severity={snackbar.severity} sx={{ width: '100%' }}>
          {snackbar.message}
        </Alert>
      </Snackbar>
      
      {/* Header with Stepper */}
      <Paper 
        elevation={4} 
        sx={{ 
          p: 4, 
          mb: 4, 
          position: 'relative', 
          overflow: 'hidden',
          borderRadius: 3,
          background: theme => `linear-gradient(135deg, ${alpha(theme.palette.background.paper, 0.9)}, ${alpha(theme.palette.background.paper, 0.95)})`,
          backdropFilter: 'blur(10px)',
          boxShadow: theme => `0 10px 40px -10px ${alpha(theme.palette.primary.main, 0.2)}`,
          transition: 'transform 0.3s, box-shadow 0.3s',
          '&:hover': {
            transform: 'translateY(-5px)',
            boxShadow: theme => `0 20px 40px -10px ${alpha(theme.palette.primary.main, 0.3)}`,
          }
        }}
      >
        {/* Decorative elements */}
        <Box sx={{ 
          position: 'absolute', 
          top: 0, 
          right: 0, 
          width: '200px', 
          height: '200px', 
          background: theme => `radial-gradient(circle, ${alpha(theme.palette.primary.main, 0.15)} 0%, ${alpha(theme.palette.primary.main, 0)} 70%)`,
          borderRadius: '0 0 0 100%',
          zIndex: 0
        }} />
        
        <Box sx={{ 
          position: 'absolute', 
          bottom: 0, 
          left: 0, 
          width: '150px', 
          height: '150px', 
          background: theme => `radial-gradient(circle, ${alpha(theme.palette.secondary.main, 0.1)} 0%, ${alpha(theme.palette.secondary.main, 0)} 70%)`,
          borderRadius: '0 100% 0 0',
          zIndex: 0
        }} />
        
        <Grid container alignItems="center" spacing={3} sx={{ position: 'relative', zIndex: 1 }}>
          <Grid item xs={12} md={6}>
            <Box sx={{ display: 'flex', alignItems: 'center', mb: 2 }}>
              <Box
                sx={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  background: theme => theme.palette.background.gradient,
                  color: 'white',
                  width: 56,
                  height: 56,
                  borderRadius: '16px',
                  mr: 3,
                  boxShadow: theme => `0 8px 16px -4px ${alpha(theme.palette.primary.main, 0.3)}`,
                  transition: 'transform 0.3s',
                  '&:hover': { transform: 'rotate(5deg) scale(1.05)' }
                }}
              >
                <ReceiptIcon sx={{ fontSize: 32 }} />
              </Box>
              <Typography 
                variant="h3" 
                component="h1" 
                sx={{ 
                  fontWeight: 700,
                  background: theme => theme.palette.background.gradient,
                  WebkitBackgroundClip: 'text',
                  WebkitTextFillColor: 'transparent',
                  letterSpacing: '0.5px'
                }}
              >
                Create Invoice
              </Typography>
            </Box>
            <Typography variant="body1" color="text.secondary" sx={{ ml: 9, mb: 1 }}>
              Generate professional invoices for your customers
            </Typography>
          </Grid>
          <Grid item xs={12} md={6}>
            <Stepper 
              activeStep={1} 
              alternativeLabel 
              sx={{ 
                mt: { xs: 3, md: 0 },
                '& .MuiStepLabel-root': {
                  transition: 'transform 0.2s',
                  '&:hover': {
                    transform: 'translateY(-2px)'
                  }
                },
                '& .MuiStepIcon-root': {
                  fontSize: 32,
                  '&.Mui-active': {
                    color: theme => theme.palette.primary.main,
                    filter: 'drop-shadow(0 4px 8px rgba(0, 0, 0, 0.2))'
                  }
                },
                '& .MuiStepConnector-line': {
                  borderColor: theme => alpha(theme.palette.divider, 0.5)
                }
              }}
            >
              <Step>
                <StepLabel>Select Customer</StepLabel>
              </Step>
              <Step>
                <StepLabel>Add Items</StepLabel>
              </Step>
              <Step>
                <StepLabel>Review & Save</StepLabel>
              </Step>
            </Stepper>
          </Grid>
        </Grid>
      </Paper>

      <Box sx={{ display: 'flex', justifyContent: 'flex-end', mb: 4 }}>
        <Box sx={{ display: 'flex', gap: 2 }}>
          <Button 
            variant="contained" 
            color="primary" 
            startIcon={<SaveIcon />} 
            onClick={handleSaveBill}
            disabled={loading}
            sx={{ 
              borderRadius: '12px', 
              px: 3, 
              py: 1.2,
              boxShadow: theme => `0 8px 16px -4px ${alpha(theme.palette.primary.main, 0.3)}`,
              transition: 'all 0.3s',
              '&:hover': {
                transform: 'translateY(-2px)',
                boxShadow: theme => `0 12px 20px -4px ${alpha(theme.palette.primary.main, 0.4)}`,
              }
            }}
          >
            {loading ? <CircularProgress size={24} color="inherit" /> : 'Save Bill'}
          </Button>
          <Button 
            variant="outlined" 
            startIcon={<PdfIcon />} 
            onClick={handleGeneratePDF}
            disabled={loading}
            sx={{ 
              borderRadius: '12px', 
              px: 3, 
              py: 1.2,
              borderWidth: '2px',
              transition: 'all 0.3s',
              '&:hover': {
                transform: 'translateY(-2px)',
                borderWidth: '2px',
              }
            }}
          >
            Generate PDF
          </Button>
        </Box>
      </Box>
      
      <Grid container spacing={3}>
        {/* Left Column */}
        <Grid item xs={12} md={4}>
          {/* Business Info Card */}
          <Card 
            elevation={3} 
            sx={{ 
              mb: 3, 
              borderRadius: 3,
              overflow: 'hidden',
              transition: 'all 0.3s ease',
              '&:hover': { 
                transform: 'translateY(-5px)', 
                boxShadow: theme => `0 12px 28px -8px ${alpha(theme.palette.primary.main, 0.25)}` 
              }
            }}
          >
            <Box sx={{ 
              p: 0.5, 
              background: theme => theme.palette.background.gradient,
            }} />
            <CardHeader
              avatar={
                <Box
                  sx={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    background: theme => theme.palette.background.gradient,
                    color: 'white',
                    width: 40,
                    height: 40,
                    borderRadius: '12px',
                    boxShadow: theme => `0 4px 8px -2px ${alpha(theme.palette.primary.main, 0.3)}`,
                  }}
                >
                  <StoreIcon />
                </Box>
              }
              title="Business Information"
              titleTypographyProps={{ 
                variant: 'h6', 
                fontWeight: 700,
                sx: {
                  background: theme => theme.palette.background.gradient,
                  WebkitBackgroundClip: 'text',
                  WebkitTextFillColor: 'transparent',
                }
              }}
              sx={{ pb: 1 }}
            />
            <Divider sx={{ mx: 2, opacity: 0.6 }} />
            <CardContent sx={{ pt: 2 }}>
              <Typography variant="h6" fontWeight="bold" gutterBottom>
                {businessInfo.name}
              </Typography>
              <Typography variant="body2" color="text.secondary" paragraph sx={{ opacity: 0.8 }}>
                {businessInfo.address}
              </Typography>
              <Stack direction="row" spacing={2}>
                <Chip 
                  icon={<AttachMoneyIcon />} 
                  label={`GST: ${businessInfo.gstNumber}`} 
                  size="small" 
                  color="primary" 
                  variant="outlined"
                  sx={{ 
                    borderRadius: '8px',
                    borderWidth: '1.5px',
                    '& .MuiChip-icon': { fontSize: '1rem' },
                    transition: 'all 0.2s',
                    '&:hover': { transform: 'translateY(-2px)' }
                  }}
                />
                <Chip 
                  icon={<PersonIcon />} 
                  label={`Ph: ${businessInfo.phone}`} 
                  size="small" 
                  color="secondary" 
                  variant="outlined"
                  sx={{ 
                    borderRadius: '8px',
                    borderWidth: '1.5px',
                    '& .MuiChip-icon': { fontSize: '1rem' },
                    transition: 'all 0.2s',
                    '&:hover': { transform: 'translateY(-2px)' }
                  }}
                />
              </Stack>
            </CardContent>
          </Card>

          {/* Customer Selection Card */}
          <Card 
            elevation={3} 
            sx={{ 
              mb: 3, 
              borderRadius: 3,
              overflow: 'hidden',
              transition: 'all 0.3s ease',
              '&:hover': { 
                transform: 'translateY(-5px)', 
                boxShadow: theme => `0 12px 28px -8px ${alpha(theme.palette.secondary.main, 0.25)}` 
              }
            }}
          >
            <Box sx={{ 
              p: 0.5, 
              background: theme => theme.palette.background.gradient,
            }} />
            <CardHeader
              avatar={
                <Box
                  sx={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    background: theme => theme.palette.background.gradient,
                    color: 'white',
                    width: 40,
                    height: 40,
                    borderRadius: '12px',
                    boxShadow: theme => `0 4px 8px -2px ${alpha(theme.palette.primary.main, 0.3)}`,
                  }}
                >
                  <PersonIcon />
                </Box>
              }
              title="Customer Information"
              titleTypographyProps={{ 
                variant: 'h6', 
                fontWeight: 700,
                sx: {
                  background: theme => theme.palette.background.gradient,
                  WebkitBackgroundClip: 'text',
                  WebkitTextFillColor: 'transparent',
                }
              }}
              sx={{ pb: 1 }}
            />
            <Divider sx={{ mx: 2, opacity: 0.6 }} />
            <CardContent sx={{ pt: 2 }}>
              <TextField
                select
                fullWidth
                label="Select Customer"
                value={selectedCustomer}
                onChange={handleCustomerChange}
                sx={{ 
                  mb: 2,
                  '& .MuiOutlinedInput-root': {
                    borderRadius: '12px',
                    transition: 'all 0.2s',
                    '&:hover': {
                      boxShadow: theme => `0 4px 8px -2px ${alpha(theme.palette.primary.main, 0.15)}`,
                    },
                    '&.Mui-focused': {
                      boxShadow: theme => `0 4px 8px -2px ${alpha(theme.palette.primary.main, 0.25)}`,
                    },
                    '&:hover fieldset': {
                      borderColor: theme => theme.palette.primary.main,
                      borderWidth: '2px',
                    },
                  },
                  '& .MuiInputLabel-root': {
                    '&.Mui-focused': {
                      color: theme => theme.palette.primary.main,
                    },
                  },
                }}
                size="medium"
                InputProps={{
                  startAdornment: (
                    <InputAdornment position="start">
                      <PersonIcon color="primary" />
                    </InputAdornment>
                  ),
                }}
              >
                {customers.map((customer) => (
                  <MenuItem key={customer._id} value={customer._id}>
                    {customer.name} - {customer.gstNumber}
                  </MenuItem>
                ))}
              </TextField>
              
              {selectedCustomer ? (
                <Fade in={Boolean(selectedCustomer)} timeout={500}>
                  <Box sx={{ 
                    mt: 2, 
                    p: 3, 
                    bgcolor: theme => alpha(theme.palette.background.paper, 0.5), 
                    borderRadius: 3, 
                    border: theme => `1px dashed ${alpha(theme.palette.primary.main, 0.3)}`,
                    boxShadow: theme => `inset 0 2px 8px -2px ${alpha(theme.palette.primary.main, 0.1)}`,
                  }}>
                    <Stack spacing={2}>
                      <Box sx={{ display: 'flex', alignItems: 'center' }}>
                        <Typography variant="body2" sx={{ fontWeight: 600, width: 80, color: 'text.secondary' }}>Address:</Typography>
                        <Typography variant="body2" sx={{ fontWeight: 500 }}>{customers.find(c => c._id === selectedCustomer)?.address}</Typography>
                      </Box>
                      <Box sx={{ display: 'flex', alignItems: 'center' }}>
                        <Typography variant="body2" sx={{ fontWeight: 600, width: 80, color: 'text.secondary' }}>Phone:</Typography>
                        <Typography variant="body2" sx={{ fontWeight: 500 }}>{customers.find(c => c._id === selectedCustomer)?.phone}</Typography>
                      </Box>
                      <Box sx={{ display: 'flex', alignItems: 'center' }}>
                        <Typography variant="body2" sx={{ fontWeight: 600, width: 80, color: 'text.secondary' }}>GSTIN:</Typography>
                        <Typography variant="body2" sx={{ fontWeight: 500 }}>{customers.find(c => c._id === selectedCustomer)?.gstNumber}</Typography>
                      </Box>
                    </Stack>
                  </Box>
                </Fade>
              ) : (
                <Box sx={{ 
                  p: 4, 
                  textAlign: 'center', 
                  bgcolor: theme => alpha(theme.palette.background.paper, 0.5),
                  borderRadius: 3,
                  border: theme => `1px dashed ${alpha(theme.palette.divider, 0.5)}`,
                }}>
                  <PersonIcon sx={{ fontSize: 40, color: 'text.disabled', mb: 1 }} />
                  <Typography variant="body1" color="text.secondary" sx={{ fontWeight: 500 }}>
                    Please select a customer to continue
                  </Typography>
                </Box>
              )}
            </CardContent>
          </Card>

          {/* Invoice Details Card */}
          <Card 
            elevation={3} 
            sx={{ 
              borderRadius: 3,
              overflow: 'hidden',
              transition: 'all 0.3s ease',
              '&:hover': { 
                transform: 'translateY(-5px)', 
                boxShadow: theme => `0 12px 28px -8px ${alpha(theme.palette.info.main, 0.25)}` 
              }
            }}
          >
            <Box sx={{ 
              p: 0.5, 
              background: theme => theme.palette.background.gradient,
            }} />
            <CardHeader
              avatar={
                <Box
                  sx={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    background: theme => theme.palette.background.gradient,
                    color: 'white',
                    width: 40,
                    height: 40,
                    borderRadius: '12px',
                    boxShadow: theme => `0 4px 8px -2px ${alpha(theme.palette.primary.main, 0.3)}`,
                  }}
                >
                  <ReceiptIcon />
                </Box>
              }
              title="Invoice Details"
              titleTypographyProps={{ 
                variant: 'h6', 
                fontWeight: 700,
                sx: {
                  background: theme => theme.palette.background.gradient,
                  WebkitBackgroundClip: 'text',
                  WebkitTextFillColor: 'transparent',
                }
              }}
              action={
                <Chip 
                  label="DRAFT" 
                  size="small" 
                  color="primary" 
                  sx={{ 
                    fontWeight: 600, 
                    borderRadius: '8px',
                    height: '22px',
                    px: 1,
                    '& .MuiChip-label': { px: 1 }
                  }} 
                />
              }
              sx={{ pb: 1 }}
            />
            <Divider />
            <CardContent>
              <Box sx={{ mb: 3, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <Typography 
                  variant="subtitle1" 
                  fontWeight="bold"
                  sx={{
                    position: 'relative',
                    '&:after': {
                      content: '""',
                      position: 'absolute',
                      bottom: -4,
                      left: 0,
                      width: '40px',
                      height: '3px',
                      background: theme => theme.palette.background.gradient,
                      borderRadius: '10px',
                    }
                  }}
                >
                  Invoice Items
                </Typography>
                <Button
                  variant="contained"
                  size="small"
                  startIcon={<AddIcon />}
                  onClick={addBillItem}
                  sx={{
                    borderRadius: '12px',
                    boxShadow: theme => `0 4px 8px -2px ${alpha(theme.palette.primary.main, 0.3)}`,
                    background: theme => theme.palette.background.gradient,
                    textTransform: 'none',
                    fontWeight: 600,
                    px: 2,
                    '&:hover': {
                      boxShadow: theme => `0 6px 12px -2px ${alpha(theme.palette.primary.main, 0.4)}`,
                      transform: 'translateY(-2px)'
                    },
                    transition: 'all 0.3s ease'
                  }}
                >
                  Add Item
                </Button>
              </Box>
              
              <Grid container spacing={2}>
                <Grid item xs={6}>
                  <Typography variant="body2" color="text.secondary">Invoice No:</Typography>
                  <Typography variant="body1" fontWeight="500">(Auto-generated)</Typography>
                </Grid>
                <Grid item xs={6}>
                  <Typography variant="body2" color="text.secondary">Date:</Typography>
                  <LocalizationProvider dateAdapter={AdapterDateFns}>
                    <DatePicker
                      value={invoiceDate}
                      onChange={(val) => setInvoiceDate(val)}
                      renderInput={(params) => <TextField {...params} fullWidth size="small" />}
                    />
                  </LocalizationProvider>
                </Grid>
              </Grid>
            </CardContent>
          </Card>
        </Grid>

        {/* Right Column removed (duplicate). Using item editor and summary below. */}
      </Grid>
      
      {/* Bill Items Section */}
      <Grid container spacing={3} sx={{ mt: 2 }}>
        <Grid item xs={12} md={6}>
          <Paper elevation={3} sx={{ p: 3, borderRadius: 3, mb: 3 }}>
            <Typography variant="h6" fontWeight="700" sx={{ mb: 2, color: 'primary.main' }}>Invoice Totals</Typography>
            
            <Grid container spacing={2}>
              <Grid item xs={6}>
                <Typography variant="body2" color="text.secondary">Subtotal</Typography>
              </Grid>
              <Grid item xs={6} sx={{ textAlign: 'right' }}>
                <Typography variant="h6" fontWeight="600">₹{calculateSubTotal().toFixed(2)}</Typography>
              </Grid>
              
              <Grid item xs={6}>
                <Typography variant="body2" color="text.secondary">GST Amount (18%)</Typography>
              </Grid>
              <Grid item xs={6} sx={{ textAlign: 'right' }}>
                <Typography variant="h6" fontWeight="600">₹{calculateGST().toFixed(2)}</Typography>
              </Grid>
              
              <Grid item xs={12}>
                <Divider sx={{ my: 1.5 }} />
              </Grid>
              
              <Grid item xs={6}>
                <Typography variant="body2" color="text.secondary">Discount</Typography>
              </Grid>
              <Grid item xs={6}>
                <TextField
                  fullWidth
                  size="small"
                  variant="outlined"
                  type="number"
                  placeholder="Discount amount"
                  value={discount}
                  onChange={(e) => setDiscount(e.target.value)}
                  InputProps={{
                    startAdornment: <InputAdornment position="start">₹</InputAdornment>,
                  }}
                  sx={{
                    '& .MuiOutlinedInput-root': {
                      borderRadius: '10px',
                      '&:hover fieldset': {
                        borderColor: theme => theme.palette.primary.main,
                        borderWidth: '2px'
                      },
                      '&.Mui-focused': {
                        boxShadow: theme => `0 0 8px ${alpha(theme.palette.primary.main, 0.25)}`,
                      },
                    },
                  }}
                />
              </Grid>
            </Grid>
          </Paper>
        </Grid>
        
        <Grid item xs={12} md={6}>
          <Paper elevation={3} sx={{ p: 3, borderRadius: 3, mb: 3 }}>
            <Box sx={{ 
              p: 3, 
              bgcolor: theme => alpha(theme.palette.primary.main, 0.9), 
              color: 'white', 
              borderRadius: 2,
              mb: 3,
              boxShadow: '0 8px 20px rgba(0,0,0,0.15)',
              transition: 'all 0.3s ease',
              '&:hover': {
                transform: 'translateY(-5px)',
                boxShadow: '0 12px 28px rgba(0,0,0,0.2)',
              }
            }}>
              <Typography variant="body1" gutterBottom>Grand Total</Typography>
              <Typography variant="h3" fontWeight="bold">₹{calculateTotal().toFixed(2)}</Typography>
            </Box>
            
            <Typography variant="body2" color="text.secondary" gutterBottom>Received Amount</Typography>
            <TextField
              fullWidth
              size="medium"
              variant="outlined"
              type="number"
              placeholder="Received amount"
              value={receivedAmount}
              onChange={(e) => setReceivedAmount(e.target.value)}
              InputProps={{
                startAdornment: <InputAdornment position="start">₹</InputAdornment>,
              }}
              sx={{
                mb: 2,
                '& .MuiOutlinedInput-root': {
                  borderRadius: '10px',
                  '&:hover fieldset': {
                    borderColor: theme => theme.palette.primary.main,
                    borderWidth: '2px'
                  },
                  '&.Mui-focused': {
                    boxShadow: theme => `0 0 8px ${alpha(theme.palette.primary.main, 0.25)}`,
                  },
                },
              }}
            />
            
            {receivedAmount > 0 && (
              <Box sx={{ 
                mt: 2, 
                p: 2, 
                display: 'flex', 
                justifyContent: 'space-between', 
                alignItems: 'center',
                bgcolor: theme => alpha(receivedAmount >= calculateTotal() ? theme.palette.success.main : theme.palette.error.main, 0.1),
                borderRadius: 2
              }}>
                <Typography variant="body1" fontWeight="600" color="text.primary">Balance:</Typography>
                <Chip 
                  label={`₹${(calculateTotal() - receivedAmount).toFixed(2)}`} 
                  color={receivedAmount >= calculateTotal() ? 'success' : 'error'}
                  variant="filled"
                  size="medium"
                  sx={{ fontWeight: 'bold', fontSize: '1rem', height: 32, borderRadius: '8px' }}
                />
              </Box>
            )}
          </Paper>
        </Grid>
        
        <Grid item xs={12}>
            <Paper elevation={3} sx={{ p: 3, borderRadius: 3, mb: 3 }}>
              <Typography 
                variant="subtitle1" 
                fontWeight="bold"
                sx={{
                  mb: 2,
                  position: 'relative',
                  '&:after': {
                    content: '""',
                    position: 'absolute',
                    bottom: -4,
                    left: 0,
                    width: '40px',
                    height: '3px',
                    background: theme => theme.palette.background.gradient,
                    borderRadius: '10px',
                  }
                }}
              >
                Additional Notes
              </Typography>
              <TextField
                fullWidth
                multiline
                rows={4}
                label="Notes"
                placeholder="Add any additional notes here..."
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                sx={{ 
                  '& .MuiOutlinedInput-root': {
                    borderRadius: '12px',
                    transition: 'all 0.2s',
                    '&:hover': {
                      boxShadow: theme => `0 4px 8px -2px ${alpha(theme.palette.primary.main, 0.15)}`,
                    },
                    '&.Mui-focused': {
                      boxShadow: theme => `0 4px 8px -2px ${alpha(theme.palette.primary.main, 0.25)}`,
                    },
                    '&:hover fieldset': {
                      borderColor: theme => theme.palette.primary.main,
                      borderWidth: '2px',
                    },
                  },
                  '& .MuiInputLabel-root': {
                    '&.Mui-focused': {
                      color: theme => theme.palette.primary.main,
                    },
                  },
                }}
              />
            </Paper>
          </Grid>
      </Grid>
      
      <Grid container spacing={3} sx={{ mt: 2 }}>
        <Grid item xs={12}>
          <Card sx={{ mt: 4, borderRadius: 2, boxShadow: 3 }}>
            <CardHeader
              title="Invoice Items"
              action={
                <Button
                  startIcon={<AddIcon />}
                  variant="contained"
                  onClick={addBillItem}
                  sx={{ borderRadius: '4px' }}
                >
                  Add Item
                </Button>
              }
            />
            <CardContent>
              <TableContainer>
                <Table>
                  <TableHead>
                    <TableRow>
                      <TableCell sx={{ fontWeight: 600, width: '60px' }}>Sr. No.</TableCell>
                      <TableCell sx={{ fontWeight: 600 }}>Items</TableCell>
                      <TableCell sx={{ fontWeight: 600, width: '120px' }}>Quantity</TableCell>
                      <TableCell sx={{ fontWeight: 600, width: '150px' }}>Price / Unit</TableCell>
                      <TableCell sx={{ fontWeight: 600, width: '150px' }}>Tax / Unit</TableCell>
                      <TableCell sx={{ fontWeight: 600, width: '120px' }}>Amount</TableCell>
                      <TableCell sx={{ fontWeight: 600, width: '80px' }}>Actions</TableCell>
                    </TableRow>
                  </TableHead>
                  <TableBody>
                    {billItems.map((item, index) => (
                      <TableRow 
                        key={index}
                        sx={{
                          transition: 'all 0.2s ease',
                          '&:hover': {
                            backgroundColor: 'rgba(0, 0, 0, 0.02)',
                          },
                        }}
                      >
                        <TableCell>{index + 1}</TableCell>
                        <TableCell>
                          <TextField
                            select
                            value={item.productId}
                            onChange={(e) => handleProductChange(index, 'productId', e.target.value)}
                            fullWidth
                            size="small"
                            sx={{ 
                              '& .MuiOutlinedInput-root': {
                                '&:hover fieldset': {
                                  borderColor: theme => theme.palette.primary.main,
                                },
                              },
                            }}
                          >
                            {products.map((product) => (
                              <MenuItem key={product._id} value={product._id}>
                                {product.name}
                              </MenuItem>
                            ))}
                          </TextField>
                        </TableCell>
                        <TableCell>
                          <TextField
                            type="number"
                            value={item.quantity}
                            onChange={(e) => handleProductChange(index, 'quantity', Number(e.target.value))}
                            inputProps={{ min: 1 }}
                            fullWidth
                            size="small"
                            sx={{ 
                              '& .MuiOutlinedInput-root': {
                                '&:hover fieldset': {
                                  borderColor: theme => theme.palette.primary.main,
                                },
                              },
                            }}
                          />
                        </TableCell>
                        <TableCell>
                          <TextField
                            type="number"
                            value={item.pricePerUnit}
                            onChange={(e) => handleProductChange(index, 'pricePerUnit', Number(e.target.value))}
                            inputProps={{ min: 0 }}
                            fullWidth
                            size="small"
                            sx={{ 
                              '& .MuiOutlinedInput-root': {
                                '&:hover fieldset': {
                                  borderColor: theme => theme.palette.primary.main,
                                },
                              },
                            }}
                          />
                        </TableCell>
                        <TableCell>
                          <TextField
                            type="number"
                            value={item.taxPerUnit}
                            onChange={(e) => handleProductChange(index, 'taxPerUnit', Number(e.target.value))}
                            inputProps={{ min: 0 }}
                            fullWidth
                            size="small"
                            sx={{ 
                              '& .MuiOutlinedInput-root': {
                                '&:hover fieldset': {
                                  borderColor: theme => theme.palette.primary.main,
                                },
                              },
                            }}
                          />
                        </TableCell>
                        <TableCell sx={{ fontWeight: 500 }}>
                          ₹{Number((item.quantity || 0) * ((item.pricePerUnit || 0) + (item.taxPerUnit || 0)) || 0).toLocaleString('en-IN', {
                            minimumFractionDigits: 2,
                            maximumFractionDigits: 2
                          })}
                        </TableCell>
                        <TableCell>
                          <Tooltip title="Remove Item">
                            <IconButton 
                              onClick={() => removeBillItem(index)} 
                              color="error"
                              size="small"
                              sx={{ 
                                transition: 'all 0.2s ease',
                                '&:hover': {
                                  backgroundColor: 'rgba(211, 47, 47, 0.1)',
                                  transform: 'scale(1.1)',
                                },
                              }}
                            >
                              <DeleteIcon fontSize="small" />
                            </IconButton>
                          </Tooltip>
                        </TableCell>
                      </TableRow>
              ))}
            </TableBody>
          </Table>
        </TableContainer>
      </CardContent>
    </Card>
    <Button 
      startIcon={<AddIcon />} 
      onClick={addBillItem} 
      sx={{ 
        mt: 3,
        mb: 3,
        borderRadius: '4px',
        borderStyle: 'dashed',
        borderWidth: '1px',
        transition: 'all 0.3s ease',
        '&:hover': {
          borderColor: theme => theme.palette.primary.main,
          backgroundColor: 'rgba(0, 0, 0, 0.02)',
        },
      }}
      variant="outlined"
    >
      Add Item
    </Button>

    {/* Summary Rows */}
    <Box sx={{ display: 'flex', justifyContent: 'flex-end', mt: 3 }}>
      <Paper 
        elevation={2} 
        sx={{ 
          p: 3, 
          borderRadius: 2,
          minWidth: 350,
          transition: 'all 0.3s ease',
          '&:hover': {
            boxShadow: 4,
            transform: 'translateY(-2px)'
          } 
        }}
      >
        <Typography variant="subtitle1" fontWeight="600" sx={{ mb: 2, color: 'primary.main' }}>
          Invoice Summary
        </Typography>
        <Grid container spacing={2}>
          <Grid item xs={6}>
            <Typography variant="body2" color="text.secondary">Discount</Typography>
          </Grid>
          <Grid item xs={6}>
            <TextField
              type="number"
              value={discount}
              onChange={e => setDiscount(e.target.value)}
              fullWidth
              size="small"
              InputProps={{
                startAdornment: <Typography variant="body2" sx={{ mr: 1 }}>₹</Typography>
              }}
              sx={{ 
                '& .MuiOutlinedInput-root': {
                  '&:hover fieldset': {
                    borderColor: theme => theme.palette.primary.main,
                  },
                },
              }}
            />
          </Grid>
          
          <Grid item xs={6}>
            <Typography variant="body2" color="text.secondary">Subtotal</Typography>
          </Grid>
          <Grid item xs={6} sx={{ textAlign: 'right' }}>
            <Typography fontWeight="500">₹{calculateSubTotal().toFixed(2)}</Typography>
          </Grid>
          
          <Grid item xs={6}>
            <Typography variant="body2" color="text.secondary">GST (18%)</Typography>
          </Grid>
          <Grid item xs={6} sx={{ textAlign: 'right' }}>
            <Typography fontWeight="500">₹{calculateGST().toFixed(2)}</Typography>
          </Grid>
          
          <Grid item xs={12}>
            <Divider sx={{ my: 1 }} />
          </Grid>
          
          <Grid item xs={6}>
            <Typography fontWeight="bold">Total</Typography>
          </Grid>
          <Grid item xs={6} sx={{ textAlign: 'right' }}>
            <Typography fontWeight="bold" color="primary.main">₹{calculateTotal().toFixed(2)}</Typography>
          </Grid>
          
          <Grid item xs={6}>
            <Typography variant="body2" color="text.secondary">Received Amount</Typography>
          </Grid>
          <Grid item xs={6}>
            <TextField
              type="number"
              value={receivedAmount}
              onChange={e => setReceivedAmount(e.target.value)}
              fullWidth
              size="small"
              InputProps={{
                startAdornment: <Typography variant="body2" sx={{ mr: 1 }}>₹</Typography>
              }}
              sx={{ 
                '& .MuiOutlinedInput-root': {
                  '&:hover fieldset': {
                    borderColor: theme => theme.palette.primary.main,
                  },
                },
              }}
            />
          </Grid>
          
          <Grid item xs={12}>
            <Divider sx={{ my: 1 }} />
          </Grid>
          
          <Grid item xs={6}>
            <Typography fontWeight="bold">Due Balance</Typography>
          </Grid>
          <Grid item xs={6} sx={{ textAlign: 'right' }}>
            <Typography fontWeight="bold" color="error.main">
              ₹{(calculateTotal() - receivedAmount).toFixed(2)}
            </Typography>
          </Grid>
          </Grid>
        </Paper>
      </Box>

      {/* Signature */}
      <Grid container sx={{ mt: 5 }}>
        <Grid item xs={12} sx={{ textAlign: 'right' }}>
          <Typography>Authorised Signatory For</Typography>
          <Typography fontWeight="bold">{businessInfo.name}</Typography>
        </Grid>
      </Grid>
        </Grid>
      </Grid>
    </Container>
  );
}

export default CreateBill;