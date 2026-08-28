import React, { useState } from 'react';
import { Alert } from 'react-native';
import { ScreenContainer, Header, Input, Button } from '../../components';
import { useProfile } from '../../context/ProfileContext';

// Manual override for anything Edu got wrong or that the student wants to
// update directly — the same StudentProfile record Edu writes to.
export default function EditProfileScreen({ navigation }: any) {
  const { profile, updateProfile } = useProfile();
  const [fullName, setFullName] = useState(profile.fullName ?? '');
  const [highestQualification, setHighestQualification] = useState(profile.highestQualification ?? '');
  const [cgpa, setCgpa] = useState(profile.cgpa?.toString() ?? '');
  const [graduationYear, setGraduationYear] = useState(profile.graduationYear?.toString() ?? '');
  const [activeBacklogs, setActiveBacklogs] = useState(profile.activeBacklogs?.toString() ?? '');
  const [budgetMin, setBudgetMin] = useState(profile.budgetMin?.toString() ?? '');
  const [budgetMax, setBudgetMax] = useState(profile.budgetMax?.toString() ?? '');
  const [saving, setSaving] = useState(false);

  const onSave = async () => {
    setSaving(true);
    try {
      await updateProfile({
        fullName: fullName || undefined,
        highestQualification: highestQualification || undefined,
        cgpa: cgpa ? parseFloat(cgpa) : undefined,
        graduationYear: graduationYear ? parseInt(graduationYear, 10) : undefined,
        activeBacklogs: activeBacklogs ? parseInt(activeBacklogs, 10) : undefined,
        budgetMin: budgetMin ? parseFloat(budgetMin) : undefined,
        budgetMax: budgetMax ? parseFloat(budgetMax) : undefined,
      });
      navigation.goBack();
    } catch (e) {
      Alert.alert('Could not save', 'Please try again.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <ScreenContainer keyboardAvoiding>
      <Header title="Edit profile" />
      <Input label="Full name" value={fullName} onChangeText={setFullName} />
      <Input
        label="Highest qualification"
        value={highestQualification}
        onChangeText={setHighestQualification}
      />
      <Input label="CGPA / percentage" keyboardType="decimal-pad" value={cgpa} onChangeText={setCgpa} />
      <Input
        label="Graduation year"
        keyboardType="number-pad"
        value={graduationYear}
        onChangeText={setGraduationYear}
      />
      <Input
        label="Active backlogs"
        keyboardType="number-pad"
        value={activeBacklogs}
        onChangeText={setActiveBacklogs}
      />
      <Input label="Budget min" keyboardType="decimal-pad" value={budgetMin} onChangeText={setBudgetMin} />
      <Input label="Budget max" keyboardType="decimal-pad" value={budgetMax} onChangeText={setBudgetMax} />
      <Button title="Save changes" onPress={onSave} loading={saving} />
    </ScreenContainer>
  );
}
