import { useState, useMemo } from "react";
import { useNavigate } from "react-router-dom";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Label } from "@/components/ui/label";
import { Checkbox } from "@/components/ui/checkbox";
import { mockdb, PartnerStatus, KycStatus } from "@/lib/mockdb";
import { validateCNPJ, formatCNPJ } from "@/lib/validators";
import { toast } from "@/components/ui/sonner";

export default function AffiliatesNew() {
  const navigate = useNavigate();
  const partners = mockdb.listPartners() || [];
  const [name, setName] = useState("");
  const [cnpj, setCnpj] = useState("");
  const [city, setCity] = useState("");
  const [address, setAddress] = useState("");
  const [status, setStatus] = useState<PartnerStatus>("active");
  const [kycStatus, setKycStatus] = useState<KycStatus>("pending"); // Sempre pending para novos
  const [selectedPartners, setSelectedPartners] = useState<Record<string, boolean>>({});
  const [errors, setErrors] = useState<Record<string, string>>({});

  const selectedPartnerIds = useMemo(() => 
    Object.entries(selectedPartners).filter(([,v]) => v).map(([id]) => id), 
    [selectedPartners]
  );

  const handleCnpjChange = (value: string) => {
    const formatted = formatCNPJ(value);
    setCnpj(formatted);
    
    if (errors.cnpj) {
      setErrors(prev => ({ ...prev, cnpj: "" }));
    }
  };

  const validateForm = () => {
    const newErrors: Record<string, string> = {};
    
    if (!name.trim()) {
      newErrors.name = "Nome é obrigatório";
    }
    
    if (!cnpj.trim()) {
      newErrors.cnpj = "CNPJ é obrigatório";
    } else if (!validateCNPJ(cnpj)) {
      newErrors.cnpj = "CNPJ inválido";
    }
    
    if (!city.trim()) {
      newErrors.city = "Cidade é obrigatória";
    }
    
    if (selectedPartnerIds.length === 0) {
      newErrors.partners = "Selecione pelo menos um partner";
    }
    
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const onSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!validateForm()) {
      toast.error("Por favor, corrija os erros no formulário");
      return;
    }
    
    // Show loading state
    toast.info("Cadastrando afiliado...", {
      description: "Aguarde um momento"
    });
    
    try {
      console.log('Creating affiliate with data:', {
        name: name.trim(),
        cnpj,
        city: city.trim(),
        address: address.trim() || undefined,
        status,
        kycStatus,
        associatedPartnerIds: selectedPartnerIds
      });

      // Validate required fields
      if (!name.trim()) {
        throw new Error("Nome é obrigatório");
      }
      if (!cnpj) {
        throw new Error("CNPJ é obrigatório");
      }
      if (!city.trim()) {
        throw new Error("Cidade é obrigatória");
      }
      if (selectedPartnerIds.length === 0) {
        throw new Error("Selecione pelo menos um partner");
      }

      // Use createAffiliate instead of upsertAffiliate for new records
      const affiliate = mockdb.createAffiliate({
        name: name.trim(),
        cnpj,
        city: city.trim(),
        address: address.trim() || undefined,
        associatedPartnerIds: selectedPartnerIds,
        status,
        kycStatus
      });

      console.log('Affiliate created successfully:', affiliate);
      
      // Create notification for new affiliate (optional)
      try {
        mockdb.createNotification({
          type: 'kyc',
          title: 'Novo Afiliado Cadastrado',
          message: `${name} foi cadastrado e precisa de aprovação KYC`,
          priority: 'medium',
          affiliateId: affiliate.id,
          actionUrl: '/affiliates/approvals'
        });
        console.log('Notification created successfully');
      } catch (notifError) {
        console.error('Error creating notification:', notifError);
        // Continue even if notification fails
      }
      
      toast.success(`Afiliado "${name}" cadastrado com sucesso!`, {
        description: "Redirecionando para a página de aprovações..."
      });
      
      // Small delay to show the toast
      setTimeout(() => {
        console.log('Redirecting to /affiliates/approvals');
        navigate("/affiliates/approvals");
      }, 1500);
      
    } catch (error) {
      console.error('Error creating affiliate:', error);
      const errorMessage = error instanceof Error ? error.message : 'Erro desconhecido';
      toast.error("Erro ao cadastrar afiliado", {
        description: errorMessage
      });
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Novo Afiliado</h1>
        <p className="text-muted-foreground">Cadastro de pessoa jurídica afiliada</p>
      </div>

      <form onSubmit={onSubmit} className="space-y-6">
        {/* Dados da Empresa */}
        <Card>
          <CardHeader>
            <CardTitle>Dados da Empresa</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>Razão Social *</Label>
                <Input 
                  value={name} 
                  onChange={e => setName(e.target.value)} 
                  placeholder="Nome da empresa"
                  className={errors.name ? "border-destructive" : ""}
                />
                {errors.name && <p className="text-sm text-destructive">{errors.name}</p>}
              </div>
              <div className="space-y-2">
                <Label>CNPJ *</Label>
                <Input 
                  value={cnpj} 
                  onChange={e => handleCnpjChange(e.target.value)} 
                  placeholder="00.000.000/0000-00"
                  className={errors.cnpj ? "border-destructive" : ""}
                />
                {errors.cnpj && <p className="text-sm text-destructive">{errors.cnpj}</p>}
              </div>
            </div>
            
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>Cidade *</Label>
                <Input 
                  value={city} 
                  onChange={e => setCity(e.target.value)} 
                  placeholder="Cidade"
                  className={errors.city ? "border-destructive" : ""}
                />
                {errors.city && <p className="text-sm text-destructive">{errors.city}</p>}
              </div>
              <div className="space-y-2">
                <Label>Endereço</Label>
                <Input 
                  value={address} 
                  onChange={e => setAddress(e.target.value)} 
                  placeholder="Endereço completo (opcional)"
                />
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Partners */}
        <Card>
          <CardHeader>
            <CardTitle>Partners Associados</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-2">
              <Label>Selecione os partners onde o afiliado atuará *</Label>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                {partners.map(partner => (
                  <div key={partner.id} className="flex items-center space-x-2">
                    <Checkbox
                      id={partner.id}
                      checked={selectedPartners[partner.id] || false}
                      onCheckedChange={(checked) => 
                        setSelectedPartners(prev => ({ ...prev, [partner.id]: !!checked }))
                      }
                    />
                    <Label htmlFor={partner.id} className="text-sm">
                      {partner.name} - {partner.city}
                    </Label>
                  </div>
                ))}
              </div>
              {errors.partners && <p className="text-sm text-destructive">{errors.partners}</p>}
            </div>
          </CardContent>
        </Card>

        {/* Status */}
        <Card>
          <CardHeader>
            <CardTitle>Status</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              <div className="space-y-2">
                <Label>Status</Label>
                <Select value={status} onValueChange={(v) => setStatus(v as PartnerStatus)}>
                  <SelectTrigger>
                    <SelectValue placeholder="Status" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="active">Ativo</SelectItem>
                    <SelectItem value="inactive">Inativo</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="p-3 bg-yellow-50 border border-yellow-200 rounded-lg">
                <p className="text-sm text-yellow-800">
                  <strong>Nota:</strong> O afiliado será cadastrado com status KYC "Pendente" e precisará ser aprovado na aba de Aprovações.
                </p>
              </div>
            </div>
          </CardContent>
        </Card>

        <div className="flex justify-end">
          <Button type="submit" className="bg-gradient-primary">
            Cadastrar Afiliado
          </Button>
        </div>
      </form>
    </div>
  );
}